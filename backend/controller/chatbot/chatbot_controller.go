// controller/chatbot/chatbot_controller.go - Fixed version

package chatbot

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"github.com/healthy/types"
	"gorm.io/gorm"
)

// ChatbotController holds the dependencies for the chatbot endpoints.
type ChatbotController struct {
	RAGService      *services.RAGService
	DB              *gorm.DB
	TelegramService *services.TelegramNotifier
}

func NewChatbotController(ragService *services.RAGService, db *gorm.DB, telegramService *services.TelegramNotifier) *ChatbotController {
	return &ChatbotController{
		RAGService:      ragService,
		DB:              db,
		TelegramService: telegramService,
	}
}

// ChatRequest defines the structure for the incoming chat request.
type ChatRequest struct {
	SessionID uint                   `json:"session_id" binding:"required"`
	Question  string                 `json:"question" binding:"required"`
	History   []types.HistoryMessage `json:"history" binding:"required"`
}

// AdminReplyRequest defines the structure for admin replies
type AdminReplyRequest struct {
	SessionID uint   `json:"session_id" binding:"required"`
	Message   string `json:"message" binding:"required"`
	AdminID   uint   `json:"admin_id" binding:"required"`
}

// KeywordRequest defines the structure for receiving keywords from the Python service.
type KeywordRequest struct {
	SessionID uint     `json:"session_id" binding:"required"`
	Keywords  []string `json:"keywords" binding:"required"`
}

func (cc *ChatbotController) StartChatSession(c *gin.Context) {
	userIDValue, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}

	userID, ok := userIDValue.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID format"})
		return
	}

	// สร้าง session ใหม่
	newSession := entity.ChatSession{UserID: userID}
	if err := cc.DB.Create(&newSession).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not start chat session"})
		return
	}

	
	c.JSON(http.StatusOK, gin.H{
		"sessionId": newSession.ID,
	})
}

func (cc *ChatbotController) GetChatHistory(c *gin.Context) {
	sessionIdStr := c.Param("sessionId")
	sessionId, err := strconv.ParseUint(sessionIdStr, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid session ID format"})
		return
	}

	userIDValue, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}
	userID := userIDValue.(uint)

	// ตรวจสอบความเป็นเจ้าของ Session
	var session entity.ChatSession
	if err := cc.DB.First(&session, "id = ? AND user_id = ?", sessionId, userID).Error; err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "You are not authorized to view this chat history"})
		return
	}

	// ดึงข้อความทั้งหมดใน Session
	var messages []entity.ChatMessage
	cc.DB.Where("chat_session_id = ?", sessionId).Order("created_at asc").Find(&messages)

	if messages == nil {
		messages = []entity.ChatMessage{}
	}

	c.JSON(http.StatusOK, gin.H{"messages": messages})
}



func (cc *ChatbotController) HandleChat(c *gin.Context) {
    var req ChatRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error()})
        return
    }

    userIDValue, exists := c.Get("userID")
    if !exists {
        c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
        return
    }
    userID := userIDValue.(uint)

    var chatSession entity.ChatSession
    if err := cc.DB.First(&chatSession, "id = ? AND user_id = ?", req.SessionID, userID).Error; err != nil {
        c.JSON(http.StatusForbidden, gin.H{"error": "You are not authorized to post to this session"})
        return
    }

    // บันทึกข้อความผู้ใช้และประมวลผล PII
    userMessage := entity.ChatMessage{
        ChatSessionID: req.SessionID,
        Role:          entity.RoleUser,
        Content:       req.Question,
        Type:          entity.UserMessage,
    }
    if err := cc.DB.Create(&userMessage).Error; err != nil {
        log.Printf("Error saving initial user message: %v", err)
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not save user message"})
        return
    }

    processedContent, err := services.DetectAndEncryptPII(cc.DB, req.Question, userMessage.ID)
    if err != nil {
        log.Printf("WARNING: PII processing failed for message %d: %v", userMessage.ID, err)
    }

    if err := cc.DB.Model(&userMessage).Update("Content", processedContent).Error; err != nil {
        log.Printf("Error updating user message with PII tokens for message %d: %v", userMessage.ID, err)
    }
    userMessage.Content = processedContent

    if chatSession.Status == "AdminMode" {
        cc.handleMessageToAdmin(c, req, userID, userMessage)
        return
    }

    go func() {
        wsPayload := gin.H{"type": "user_message", "payload": userMessage}
        messageBytes, _ := json.Marshal(wsPayload)
        hub := services.GetHub()
        hub.SendToSession(req.SessionID, messageBytes)
        hub.SendToAllAdmins(messageBytes)
    }()

    assistantMessage := entity.ChatMessage{
        ChatSessionID: req.SessionID,
        Role:          entity.RoleAssistant,
        Content:       "กำลังประมวลผล...",
        Type:          entity.RAGSuccess,
    }
    if err := cc.DB.Create(&assistantMessage).Error; err != nil {
        log.Printf("Error creating placeholder assistant message: %v", err)
        return
    }

    go func() {
        var currentHistoryForRAG []types.HistoryMessage
        for _, h := range req.History {
            decryptedHistoryContent, err := services.DecryptPIIForUser(cc.DB, h.Content)
            if err != nil {
                log.Printf("Warning: Failed to decrypt history message content for RAG context: %v", err)
                decryptedHistoryContent = h.Content
            }
            currentHistoryForRAG = append(currentHistoryForRAG, types.HistoryMessage{
                Role:    h.Role,
                Content: decryptedHistoryContent,
            })
        }
        currentHistoryForRAG = append(currentHistoryForRAG, types.HistoryMessage{
            Role:    "user",
            Content: req.Question,
        })

        ragResponse, err := cc.RAGService.AskQuestion(req.Question, currentHistoryForRAG, req.SessionID)
        if err != nil {
            log.Printf("Error getting answer from RAG service: %v", err)
            errorUpdate := map[string]interface{}{
                "Content": "ขออภัยค่ะ เกิดข้อผิดพลาดในการเชื่อมต่อกับระบบ AI",
                "Type":    entity.LLMFallback,
            }
            cc.DB.Model(&assistantMessage).Updates(errorUpdate)
            cc.DB.First(&assistantMessage, assistantMessage.ID)
            wsPayload := gin.H{"type": "assistant_message", "payload": assistantMessage}
            messageBytes, _ := json.Marshal(wsPayload)
            hub := services.GetHub()
            hub.SendToSession(req.SessionID, messageBytes)
            hub.SendToAllAdmins(messageBytes)
            return
        }

        // กำหนด Message Type ตาม Route
        var responseType entity.MessageType
        var sourcesJSON []byte

        switch ragResponse.Route {
        case "general_conversation":
            responseType = entity.GeneralConversation
            sourcesJSON, _ = json.Marshal([]string{})
        case "emergency_contact":
            responseType = entity.EmergencyCase
            sourcesJSON, _ = json.Marshal(ragResponse.Sources)
        case "rag_health_knowledge", "general_health_advice":
            responseType = entity.RAGSuccess
            sourcesJSON, _ = json.Marshal(ragResponse.Sources)
        case "keyword_match": // ⭐️ เพิ่ม case สำหรับ keyword mode
            responseType = entity.RAGSuccess
            sourcesJSON, _ = json.Marshal(ragResponse.Sources)
        case "keyword_no_match":
            responseType = entity.LLMFallback
            sourcesJSON, _ = json.Marshal([]string{})
        default:
            responseType = entity.RAGSuccess
            sourcesJSON, _ = json.Marshal(ragResponse.Sources)
        }

        reasonsJSON, _ := json.Marshal(ragResponse.AuditReasons)
        finalUpdates := map[string]interface{}{
            "Content":      ragResponse.Answer,
            "Sources":      string(sourcesJSON),
            "Type":         responseType,
            "HealthScore":  ragResponse.HealthScore,
            "HealthStatus": ragResponse.HealthStatus,
            "Route":        ragResponse.Route,
            "IsUnanswered": ragResponse.IsUnanswered,
            "ResponseTime": ragResponse.ResponseTime,
            "AuditReasons": string(reasonsJSON),
        }
        if err := cc.DB.Model(&assistantMessage).Updates(finalUpdates).Error; err != nil {
            log.Printf("Error updating final assistant message for ID %d: %v", assistantMessage.ID, err)
            return
        }

        cc.DB.First(&assistantMessage, assistantMessage.ID)
        wsPayload := gin.H{"type": "assistant_message", "payload": assistantMessage}
        messageBytes, _ := json.Marshal(wsPayload)
        hub := services.GetHub()
        hub.SendToSession(req.SessionID, messageBytes)
        hub.SendToAllAdmins(messageBytes)

        // ⭐️⭐️⭐️ ส่วนสำคัญ: เช็ค Emergency สำหรับทุกโหมด (ทั้ง LLM และ Keyword) ⭐️⭐️⭐️
        cc.checkAndHandleEmergency(req.SessionID, ragResponse, req.Question)

        // บันทึก Keywords
        if len(ragResponse.Keywords) > 0 {
            var keywordsToSave []entity.ChatKeyword
            for _, kw := range ragResponse.Keywords {
                if kw != "" {
                    keywordsToSave = append(keywordsToSave, entity.ChatKeyword{
                        Keyword:       kw,
                        ChatSessionID: req.SessionID,
                    })
                }
            }
            if len(keywordsToSave) > 0 {
                if err := cc.DB.Create(&keywordsToSave).Error; err != nil {
                    log.Printf("Error saving keywords for SessionID %d: %v", req.SessionID, err)
                }
            }
        }
    }()

    c.JSON(http.StatusOK, gin.H{
        "status":             "processing",
        "userMessageId":      userMessage.ID,
        "assistantMessageId": assistantMessage.ID,
    })
}

func (cc *ChatbotController) checkAndHandleEmergency(sessionID uint, ragResponse *services.RAGResponse, question string) {
    var sessionToUpdate entity.ChatSession
    if err := cc.DB.First(&sessionToUpdate, sessionID).Error; err != nil {
        log.Printf("Error fetching session %d for emergency check: %v", sessionID, err)
        return
    }

    sessionUpdates := make(map[string]interface{})
    
    if ragResponse.HealthScore < sessionToUpdate.LowestHealthScore || sessionToUpdate.LowestHealthScore == 0 {
        sessionUpdates["LowestHealthScore"] = ragResponse.HealthScore
    }

    var isCritical bool = false
    var criticalReason string

    if ragResponse.Route == "emergency_contact" || ragResponse.HealthScore == 10 {
        sessionUpdates["Status"] = "Critical"
        isCritical = true
        if ragResponse.HealthScore == 10 {
            criticalReason = "คะแนนสุขภาพ = 10 (Critical)"
        } else {
            criticalReason = "ตรวจพบเคสฉุกเฉิน (Emergency Route)"
        }
        log.Printf("🚨 CRITICAL CASE DETECTED - Session %d: %s", sessionID, criticalReason)
    } else if ragResponse.HealthStatus == "Red" {
        sessionUpdates["Status"] = "Critical"
        isCritical = true
        criticalReason = "Health Status เป็น Red"
        log.Printf("🔴 RED STATUS DETECTED - Session %d", sessionID)
    } else if ragResponse.HealthStatus == "Yellow" {
        if sessionToUpdate.Status != "Critical" && sessionToUpdate.Status != "AdminMode" {
            sessionUpdates["Status"] = "Pending"
        }
    }

    if len(sessionUpdates) > 0 {
        if err := cc.DB.Model(&sessionToUpdate).Updates(sessionUpdates).Error; err != nil {
            log.Printf("Error updating session %d: %v", sessionID, err)
        }
    }

    if isCritical && cc.TelegramService != nil {
        go cc.TelegramService.SendCriticalNotification(sessionID, criticalReason, question)
    }
}



func (cc *ChatbotController) handleMessageToAdmin(c *gin.Context, req ChatRequest, userID uint, processedUserMessage entity.ChatMessage) {
	// ไม่ต้องสร้างหรือบันทึก userMessage ใหม่ เพราะเราได้ทำไปแล้วใน HandleChat

	// กระจายข้อความไปยัง WebSocket (สำหรับแอดมินและผู้ใช้ในห้อง)
	go func() {
		wsPayload := gin.H{
			"type":      "user_message_to_admin", // หรือใช้ "user_message" ก็ได้เพื่อให้ UI ฝั่ง user แสดงผลเหมือนกัน
			"sessionId": req.SessionID,
			"payload":   processedUserMessage, // <-- ใช้ข้อความที่ประมวลผลแล้ว
		}
		messageBytes, err := json.Marshal(wsPayload)
		if err == nil {
			hub := services.GetHub()
			// ส่งไปยัง session ของผู้ใช้
			hub.SendToSession(req.SessionID, messageBytes)
			// ส่งให้แอดมินทุกคนที่เชื่อมต่ออยู่
			hub.SendToAllAdmins(messageBytes)
		}
	}()

	// ส่งการแจ้งเตือนไปยัง Telegram (ถ้ามี)
	if cc.TelegramService != nil {
		go func() {
			// ส่งแจ้งเตือนแอดมิน - ใช้ method ที่ถูกต้อง
			// เราจะส่งข้อความดิบไปให้แอดมินใน Telegram เพื่อให้อ่านง่าย
			cc.TelegramService.SendAdminNotification(req.SessionID, userID, req.Question)
		}()
	}

	c.JSON(http.StatusOK, gin.H{
		"status":    "Message sent to admin",
		"messageId": processedUserMessage.ID,
		"adminMode": true,
	} )
}
// AdminReply handles admin replies to user messages
func (cc *ChatbotController) AdminReply(c *gin.Context) {
	var req AdminReplyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error()})
		return
	}

	// ตรวจสอบสิทธิ์แอดมิน (คุณอาจต้องสร้าง middleware สำหรับตรวจสอบ admin)
	adminIDValue, exists := c.Get("adminID") // หรือใช้ userID ถ้า admin ใช้ระบบเดียวกัน
	if !exists {
		// ใช้ userID ชั่วคราวถ้าไม่มี adminID
		userIDValue, exists := c.Get("userID")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Admin not authenticated"})
			return
		}
		req.AdminID = userIDValue.(uint)
	} else {
		req.AdminID = adminIDValue.(uint)
	}

	// ตรวจสอบว่า session มีอยู่จริง
	var session entity.ChatSession
	if err := cc.DB.First(&session, req.SessionID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	// เปลี่ยน Status เป็น AdminMode
	cc.DB.Model(&session).Update("status", "AdminMode")

	// บันทึกข้อความของแอดมิน
	adminMessage := entity.ChatMessage{
		ChatSessionID: req.SessionID,
		Role:          entity.RoleAdmin,
		Content:       req.Message,
		Type:          entity.AdminMessage,
		// หมายเหตุ: หากต้องการเก็บ AdminID ต้องเพิ่ม field ใน entity.ChatMessage
	}

	
	if err := cc.DB.Create(&adminMessage).Error; err != nil {
		log.Printf("Error saving admin message: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not save admin message"})
		return
	}

	// ส่งข้อความไปยังผู้ใช้ผ่าน WebSocket
	go func() {
		wsPayload := gin.H{
			"type": "admin_reply",
			"payload": gin.H{
				"ID":        adminMessage.ID,
				"Content":   adminMessage.Content,
				"AdminID":   req.AdminID,
				"CreatedAt": adminMessage.CreatedAt,
			},
		}
		messageBytes, err := json.Marshal(wsPayload)
		if err == nil {
			hub := services.GetHub()
			hub.SendToSession(req.SessionID, messageBytes)
		}
	}()

	c.JSON(http.StatusOK, gin.H{
		"status":    "Admin reply sent",
		"messageId": adminMessage.ID,
	})
}

// DisableAdminMode allows users to exit admin mode and return to chatbot
func (cc *ChatbotController) DisableAdminMode(c *gin.Context) {
	sessionIdStr := c.Param("sessionId")
	sessionId, err := strconv.ParseUint(sessionIdStr, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid session ID format"})
		return
	}

	userIDValue, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}
	userID := userIDValue.(uint)

	// ตรวจสอบความเป็นเจ้าของ Session
	var session entity.ChatSession
	if err := cc.DB.First(&session, "id = ? AND user_id = ?", sessionId, userID).Error; err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "You are not authorized to modify this session"})
		return
	}

	// เปลี่ยน Status กลับเป็น Active
	if err := cc.DB.Model(&session).Update("status", "Active").Error; err != nil {
		log.Printf("Error disabling admin mode for session %d: %v", sessionId, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not disable admin mode"})
		return
	}

	// แจ้งเตือนผ่าน WebSocket
	go func() {
		wsPayload := gin.H{
			"type": "admin_mode_disabled",
			"payload": gin.H{
				"sessionId": sessionId,
				"message":   "กลับสู่โหมดแชทบอทแล้ว",
			},
		}
		messageBytes, err := json.Marshal(wsPayload)
		if err == nil {
			hub := services.GetHub()
			hub.SendToSession(uint(sessionId), messageBytes)
		}
	}()
	
	c.JSON(http.StatusOK, gin.H{
		"status":    "Admin mode disabled",
		"sessionId": sessionId,
	})
}

// GetAdminSessions retrieves all sessions that need admin attention
func (cc *ChatbotController) GetAdminSessions(c *gin.Context) {
	// ตรวจสอบสิทธิ์แอดมิน
	_, exists := c.Get("adminID")
	if !exists {
		// ใช้ userID ชั่วคราวถ้าไม่มี adminID
		_, exists := c.Get("userID")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Admin not authenticated"})
			return
		}
	}

	var sessions []entity.ChatSession
	// ดึง sessions ที่มีสถานะ Critical, Pending หรือ AdminMode
	if err := cc.DB.Where("status IN ?", []string{"Critical", "Pending", "AdminMode"}).
		Preload("User").
		Order("updated_at desc").
		Find(&sessions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not fetch admin sessions"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"sessions": sessions})
}

// GetSessionMessages retrieves messages for a specific session (for admin view)
func (cc *ChatbotController) GetSessionMessages(c *gin.Context) {
	sessionIdStr := c.Param("sessionId")
	sessionId, err := strconv.ParseUint(sessionIdStr, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid session ID format"})
		return
	}

	// ตรวจสอบสิทธิ์แอดมิน
	_, exists := c.Get("adminID")
	if !exists {
		_, exists := c.Get("userID")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Admin not authenticated"})
			return
		}
	}

	var messages []entity.ChatMessage
	if err := cc.DB.Where("chat_session_id = ?", sessionId).
		Order("created_at asc").
		Find(&messages).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not fetch messages"})
		return
	}

	// ถอดรหัส PII สำหรับแอดมิน (ถ้าจำเป็น)
	for i := range messages {
		if messages[i].Role == entity.RoleUser {
			// ใช้ DecryptPIIForUser ชั่วคราวถ้าไม่มี DecryptPIIForAdmin
			decryptedContent, err := services.DecryptPIIForUser(cc.DB, messages[i].Content)
			if err == nil {
				messages[i].Content = decryptedContent
			}
		}
	}

	c.JSON(http.StatusOK, gin.H{"messages": messages})
}

type FeedbackRequest struct {
	MessageID int `json:"messageId" binding:"required"`
	Status    int `json:"status"`
}

func (cc *ChatbotController) HandleFeedback(c *gin.Context) {
	userIDValue, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}
	userID := userIDValue.(uint)

	var req FeedbackRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request: " + err.Error()})
		return
	}

	var msg entity.ChatMessage
	if err := cc.DB.First(&msg, req.MessageID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Message not found"})
		return
	}

	// ตรวจสอบว่า message อยู่ใน session ของ user
	var session entity.ChatSession
	if err := cc.DB.First(&session, "id = ? AND user_id = ?", msg.ChatSessionID, userID).Error; err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "You are not authorized to feedback this message"})
		return
	}

	// อัปเดต feedback
	msg.FeedbackStatus = req.Status
	if err := cc.DB.Save(&msg).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save feedback"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": "Feedback saved", "messageId": msg.ID, "feedback": msg.FeedbackStatus})
}


// GetDecryptedChatHistory ดึงประวัติการสนทนาและถอดรหัสข้อมูล PII สำหรับผู้ใช้เจ้าของ Session
func (cc *ChatbotController) GetDecryptedChatHistory(c *gin.Context) {
	sessionIdStr := c.Param("sessionId")
	sessionId, err := strconv.ParseUint(sessionIdStr, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid session ID format"})
		return
	}

	userIDValue, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}
	userID, ok := userIDValue.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID format in context"})
		return
	}

	// ตรวจสอบความเป็นเจ้าของ Session
	var session entity.ChatSession
	if err := cc.DB.First(&session, "id = ? AND user_id = ?", sessionId, userID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusForbidden, gin.H{"error": "You are not authorized to view this chat history"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error checking session ownership"})
		}
		return
	}

	// ดึงข้อความทั้งหมดใน Session
	var messages []entity.ChatMessage
	if err := cc.DB.Where("chat_session_id = ?", sessionId).Order("created_at asc").Find(&messages).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not fetch messages for the session"})
		return
	}

	// ถอดรหัส PII ในข้อความของผู้ใช้
	var responseMessages []entity.ChatMessage
	for _, msg := range messages {
		if msg.Role == entity.RoleUser {
			decryptedContent, err := services.DecryptPIIForUser(cc.DB, msg.Content)
			if err != nil {
				log.Printf("Error decrypting PII for message %d: %v", msg.ID, err)
			} else {
				msg.Content = decryptedContent
			}
		}
		responseMessages = append(responseMessages, msg)
	}

	if responseMessages == nil {
		responseMessages = []entity.ChatMessage{}
	}

	c.JSON(http.StatusOK, gin.H{"messages": responseMessages})
}


// ⭐️ แก้ไขฟังก์ชันนี้ให้มีการประมวลผล PII ก่อนเรียก handleMessageToAdmin ⭐️
func (cc *ChatbotController) SendMessageToAdmin(c *gin.Context) {
	var req ChatRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error( )})
		return
	}

	// ดึง UserID และตรวจสอบความเป็นเจ้าของ Session
	userIDValue, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"} )
		return
	}
	userID := userIDValue.(uint)

	var chatSession entity.ChatSession
	if err := cc.DB.First(&chatSession, "id = ? AND user_id = ?", req.SessionID, userID).Error; err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "You are not authorized to post to this session"} )
		return
	}

	log.Printf("🔍 Direct admin message for Session ID %d from User ID %d", req.SessionID, userID)

	// --- ⭐️ เพิ่ม Logic การประมวลผล PII เข้ามาที่นี่ ⭐️ ---

	// 1. บันทึกข้อความดิบเพื่อจอง ID
	userMessage := entity.ChatMessage{
		ChatSessionID: req.SessionID,
		Role:          entity.RoleUser,
		Content:       req.Question, // บันทึกข้อความดิบ
		Type:          entity.UserMessage,
	}
	if err := cc.DB.Create(&userMessage).Error; err != nil {
		log.Printf("Error saving direct admin message: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not save message"} )
		return
	}

	// 2. ตรวจจับและเข้ารหัส PII
	processedContent, err := services.DetectAndEncryptPII(cc.DB, req.Question, userMessage.ID)
	if err != nil {
		log.Printf("WARNING: PII processing failed for direct admin message %d: %v", userMessage.ID, err)
	}

	// 3. อัปเดตข้อความใน DB ให้เป็นเวอร์ชัน Token
	if err := cc.DB.Model(&userMessage).Update("Content", processedContent).Error; err != nil {
		log.Printf("Error updating direct admin message with PII tokens for message %d: %v", userMessage.ID, err)
	}
	userMessage.Content = processedContent // อัปเดต Content ใน struct

	// --- จบส่วน PII ---

	// Force set to admin mode
	if chatSession.Status != "AdminMode" {
		cc.DB.Model(&chatSession).Update("status", "AdminMode")
	}

	// ⭐️ ส่งข้อความที่ประมวลผลแล้วไปยังแอดมินโดยตรง ⭐️
	cc.handleMessageToAdmin(c, req, userID, userMessage)
}