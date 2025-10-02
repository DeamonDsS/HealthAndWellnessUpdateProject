// D:\health-and-wellness\backend\controller\chatbot\dashboard_controller.go

package chatbot

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"gorm.io/gorm"
)

// --- Structs สำหรับ Response ---

// สำหรับการ์ดสรุปผลด้านบน
type DashboardCardsResponse struct {
	TotalConversations int64 `json:"total_conversations"`
	CriticalCases      int64 `json:"critical_cases"`
	PendingReview      int64 `json:"pending_review"`
	Resolved           int64 `json:"resolved"`
}

// สำหรับแต่ละแถวในตารางประวัติ
type ConversationHistoryItem struct {
	SessionID        uint      `json:"session_id"`
	PatientName      string    `json:"patient_name"`
	PatientUserID    string    `json:"patient_user_id"`
	InitialComplaint string    `json:"initial_complaint"`
	StartedAt        time.Time `json:"started_at"`
	HealthScore      int       `json:"health_score"`
	MessageCount     int64     `json:"message_count"`
	Tag              string    `json:"-" gorm:"column:tag"`
	Tags             []string  `json:"tags"`
	Status           string    `json:"status"`
	LastUpdated      time.Time `json:"last_updated"`
}

// สำหรับการอัปเดตสถานะ
type UpdateStatusRequest struct {
	Status string `json:"status" binding:"required,oneof=Resolved Pending Critical"`
}

// --- Controller Functions ---

// 1. GET /api-chatbot/dashboard/cards
func GetDashboardCards(c *gin.Context) {
	db := config.DB()
	var cards DashboardCardsResponse

	db.Model(&entity.ChatSession{}).Count(&cards.TotalConversations)
	db.Model(&entity.ChatSession{}).Where("status = ?", "Critical").Count(&cards.CriticalCases)
	db.Model(&entity.ChatSession{}).Where("status = ?", "Pending").Count(&cards.PendingReview)
	db.Model(&entity.ChatSession{}).Where("status = ?", "Resolved").Count(&cards.Resolved)
	
	c.JSON(http.StatusOK, cards)
}

// D:\health-and-wellness\backend\controller\chatbot\dashboard_controller.go

// 2. GET /api-chatbot/dashboard/history
func GetConversationHistory(c *gin.Context) {
	db := config.DB()
	
	var sessions []entity.ChatSession
    
    // ⭐️ แยกตัวแปร status ออกมา เพื่อใช้ในการตัดสินใจด้านล่าง
	status := c.Query("status")

    // เริ่มต้น query โดยยังไม่ใช้ Unscoped()
	query := db.Preload("User").Order("created_at desc")

	// Apply status filter at database level
    if status != "" {
        if status == "trash" {
            // ✅ ถ้าเป็น trash ให้ใช้ Unscoped() เพื่อเข้าถึงข้อมูลที่ถูกลบ
            // และเพิ่มเงื่อนไขการค้นหาข้อมูลที่ถูกลบ
            query = db.Unscoped().Preload("User").Order("created_at desc").Where("deleted_at IS NOT NULL")
        } else {
            // ถ้าเป็น status อื่นๆ ให้ดึงเฉพาะรายการที่ยังไม่ถูกลบ
            query = query.Where("status = ? AND deleted_at IS NULL", status)
        }
    } else {
        // ✅ ถ้าไม่มีการ filter (all) ให้ดึงเฉพาะรายการที่ยังไม่ถูกลบ
        query = query.Where("deleted_at IS NULL")
    }

	if err := query.Find(&sessions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not fetch chat sessions: " + err.Error( )})
		return
	}

	// Apply search filter in memory (ส่วนนี้ทำงานเหมือนเดิม)
	search := c.Query("search")
	if search != "" {
		// ... (โค้ดส่วน search filter ไม่ต้องแก้ไข)
		var filteredSessions []entity.ChatSession
		searchLower := strings.ToLower(search)
		
		for _, session := range sessions {
			shouldInclude := false
			
			if session.User != nil {
				userName := session.User.UserName
				if userName != "" && strings.Contains(strings.ToLower(userName), searchLower) {
					shouldInclude = true
				}
				
				userIDFormats := []string{
					fmt.Sprintf("user_%03d", session.User.ID),
					fmt.Sprintf("user_%d", session.User.ID),
					fmt.Sprintf("%d", session.User.ID),
				}
				
				for _, userID := range userIDFormats {
					if strings.Contains(strings.ToLower(userID), searchLower) {
						shouldInclude = true
						break
					}
				}
			}
			
			if shouldInclude {
				filteredSessions = append(filteredSessions, session)
			}
		}
		sessions = filteredSessions
	}

	// Build response
	var response []ConversationHistoryItem
	for _, s := range sessions {
        // ⭐️⭐️⭐️ จุดแก้ไขสำคัญอยู่ตรงนี้ ⭐️⭐️⭐️
        // สร้าง db instance ชั่วคราวสำหรับใช้ในลูปนี้
        dbForLoop := db 
        if status == "trash" {
            // ถ้ากำลังดู trash ให้ใช้ Unscoped() กับ db instance นี้
            dbForLoop = db.Unscoped()
        }

		var firstMessage entity.ChatMessage
        // ใช้ dbForLoop ที่อาจจะมี Unscoped() ติดมาด้วย
		dbForLoop.Where("chat_session_id = ?", s.ID).Order("created_at asc").First(&firstMessage)

		var messageCount int64
        // ใช้ dbForLoop ที่อาจจะมี Unscoped() ติดมาด้วย
		dbForLoop.Model(&entity.ChatMessage{}).Where("chat_session_id = ?", s.ID).Count(&messageCount)

		var lastMessage entity.ChatMessage
        // ใช้ dbForLoop ที่อาจจะมี Unscoped() ติดมาด้วย
		dbForLoop.Where("chat_session_id = ?", s.ID).Order("created_at desc").First(&lastMessage)
		
		tags := []string{}
		if lastMessage.Route != "" {
			tags = append(tags, lastMessage.Route)
		}
		
		var patientName string
		var patientUserID string
		if s.User != nil {
			patientName = s.User.UserName
			if patientName == "" {
				patientName = fmt.Sprintf("User_%d", s.User.ID)
			}
			patientUserID = fmt.Sprintf("user_%03d", s.User.ID)
		} else {
			patientName = "Unknown User"
			patientUserID = fmt.Sprintf("user_%03d", s.UserID)
		}

		item := ConversationHistoryItem{
			SessionID:        s.ID,
			PatientName:      patientName,
			PatientUserID:    patientUserID,
			InitialComplaint: firstMessage.Content,
			StartedAt:        s.CreatedAt,
			HealthScore:      s.LowestHealthScore,
			MessageCount:     messageCount,
			Tags:             tags,
			Status:           s.Status,
			LastUpdated:      s.UpdatedAt,
		}
		response = append(response, item)
	}

	c.JSON(http.StatusOK, gin.H{"results": response} )
}


// ในไฟล์: controller/chatbot/dashboard_controller.go

func GetConversationDetails(c *gin.Context) {
	db := config.DB()
	sessionId := c.Param("sessionId")

	var messages []entity.ChatMessage
	if err := db.Where("chat_session_id = ?", sessionId).Order("created_at asc").Find(&messages).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not fetch messages"} )
		return
	}

	// ⭐️ ส่วนนี้ทำงานถูกต้องแล้ว ⭐️
	for i := range messages {
		// ปกปิดข้อมูล PII ในข้อความของ User เท่านั้น
		if messages[i].Role == entity.RoleUser {
			messages[i].Content = services.MaskPIIForAdmin(messages[i].Content)
		}
	}

	if messages == nil {
		messages = []entity.ChatMessage{}
	}

	c.JSON(http.StatusOK, gin.H{"messages": messages} )
}

// 4. PUT /api-chatbot/dashboard/history/:sessionId/status
func UpdateConversationStatus(c *gin.Context) {
	db := config.DB()
	sessionIdStr := c.Param("sessionId")
    sessionId, _ := strconv.ParseUint(sessionIdStr, 10, 32)
	

	var req UpdateStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error()})
		return
	}

	var session entity.ChatSession
	if err := db.First(&session, sessionId).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Chat session not found"})
		return
	}

	session.Status = req.Status
	if err := db.Save(&session).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update session status"})
		return
	}
	services.ActivityLog(c, 2, 14, uint(sessionId), services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"status": "success", "updated_session": session})
}

// เพิ่ม Struct สำหรับรับ Request จาก Admin
type AdminMessageRequest struct {
	Content string `json:"content" binding:"required"`
}

// 5. POST /api-chatbot/dashboard/history/:sessionId/reply
func AdminReplyToSession(c *gin.Context) {
    db := config.DB()
    sessionIdStr := c.Param("sessionId")
    sessionId, _ := strconv.ParseUint(sessionIdStr, 10, 32) // แปลงเป็น uint

    var req AdminMessageRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request: " + err.Error( )})
        return
    }

    var session entity.ChatSession
    if err := db.First(&session, uint(sessionId)).Error; err != nil {
        c.JSON(http.StatusNotFound, gin.H{"error": "Chat session not found"} )
        return
    }

    adminMessage := entity.ChatMessage{
        ChatSessionID: session.ID,
        Role:          entity.RoleAdmin,
        Content:       req.Content,
        Type:          entity.AdminMessage,
    }

    if err := db.Create(&adminMessage).Error; err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save admin message"} )
        return
    }

	services.ActivityLog(c, 15, 14, adminMessage.ID, services.GetTokenUser(c))
    
    // --- ⭐️⭐️⭐️ ส่วนที่เพิ่มเข้ามา ⭐️⭐️⭐️ ---
    // 1. สร้าง Payload สำหรับส่งผ่าน WebSocket
    wsPayload := gin.H{
        "type":    "admin_reply",
        "payload": adminMessage,
    }

    // 2. แปลง Payload เป็น JSON
    messageBytes, err := json.Marshal(wsPayload)
    if err != nil {
        log.Printf("[WS Error] Failed to marshal admin reply for SessionID %d: %v", session.ID, err)
        // ไม่ต้อง return error เพราะข้อความถูกบันทึกลง DB แล้ว
    } else {
        // 3. สั่งให้ Hub ส่งข้อความไปยังห้องที่ถูกต้อง
        hub := services.GetHub()
        hub.SendToSession(session.ID, messageBytes)
    }
    // --- จบส่วนที่เพิ่มเข้ามา ---

    c.JSON(http.StatusCreated, gin.H{"status": "success", "message": adminMessage} )
}

type BulkActionRequest struct {
    SessionIDs []uint `json:"session_ids" binding:"required"`
}

func BulkSoftDeleteWithCascade(c *gin.Context) {
    db := config.DB()
    var req BulkActionRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error( )})
        return
    }

    if len(req.SessionIDs) == 0 {
        c.JSON(http.StatusBadRequest, gin.H{"error": "No session IDs provided"} )
        return
    }

    // ใช้ Transaction เพื่อให้แน่ใจว่าการ Soft Delete ทั้งหมดจะสำเร็จหรือล้มเหลวไปพร้อมกัน
    err := db.Transaction(func(tx *gorm.DB) error {
        // 1. Soft Delete Keywords ที่เกี่ยวข้องทั้งหมด
        // ไม่ต้องใช้ Unscoped() เพราะเราจะจัดการกับข้อมูลที่ยัง Active อยู่
        // การเรียก .Delete() บนโมเดลที่มี gorm.Model จะเป็นการทำ Soft Delete โดยอัตโนมัติ
        if err := tx.Where("chat_session_id IN ?", req.SessionIDs).Delete(&entity.ChatKeyword{}).Error; err != nil {
            return fmt.Errorf("failed to soft-delete chat keywords: %w", err)
        }

        // 2. Soft Delete Messages ที่เกี่ยวข้องทั้งหมด
        if err := tx.Where("chat_session_id IN ?", req.SessionIDs).Delete(&entity.ChatMessage{}).Error; err != nil {
            return fmt.Errorf("failed to soft-delete chat messages: %w", err)
        }

        // 3. Soft Delete Chat Sessions หลัก
        if err := tx.Where("id IN ?", req.SessionIDs).Delete(&entity.ChatSession{}).Error; err != nil {
            return fmt.Errorf("failed to soft-delete chat sessions: %w", err)
        }

		adminUserID := services.GetTokenUser(c)
    	for _, sessionId := range req.SessionIDs {
        	services.ActivityLog(c, 4, 14, sessionId, adminUserID)
    	}
        // หากทุกอย่างสำเร็จ ให้ commit transaction
        return nil
    })

    if err != nil {
        log.Printf("Error during cascading soft-delete transaction: %v", err)
        c.JSON(http.StatusInternalServerError, gin.H{"error": "A failure occurred during the deletion process. " + err.Error( )})
        return
    }

    c.JSON(http.StatusOK, gin.H{
        "status":  "success",
        "message": fmt.Sprintf("%d sessions and their related data have been moved to trash", len(req.SessionIDs )),
    })
}
// 7. POST /api-chatbot/dashboard/history/restore
func BulkRestoreSessions(c *gin.Context) {
    db := config.DB()
    var req BulkActionRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error( )})
        return
    }

    if len(req.SessionIDs) == 0 {
        c.JSON(http.StatusBadRequest, gin.H{"error": "No session IDs provided"} )
        return
    }

    // ใช้ Transaction เพื่อให้แน่ใจว่าการกู้คืนข้อมูลทั้งหมดจะสำเร็จหรือล้มเหลวไปพร้อมกัน
    err := db.Transaction(func(tx *gorm.DB) error {
        // 1. กู้คืน ChatKeywords ที่เกี่ยวข้อง (เผื่อในอนาคต ChatKeyword มี Soft Delete)
        // ใช้ Unscoped() เพื่อให้สามารถค้นหาข้อมูลที่ถูกลบไปแล้วได้
        if err := tx.Model(&entity.ChatKeyword{}).Unscoped().Where("chat_session_id IN ?", req.SessionIDs).Update("deleted_at", nil).Error; err != nil {
            return fmt.Errorf("failed to restore chat keywords: %w", err)
        }

        // 2. กู้คืน ChatMessages ที่เกี่ยวข้อง (เผื่อในอนาคต ChatMessage มี Soft Delete)
        if err := tx.Model(&entity.ChatMessage{}).Unscoped().Where("chat_session_id IN ?", req.SessionIDs).Update("deleted_at", nil).Error; err != nil {
            return fmt.Errorf("failed to restore chat messages: %w", err)
        }

        // 3. กู้คืน ChatSessions หลัก
        // ใช้ Unscoped() เพื่อเข้าถึงข้อมูลที่ถูก soft-deleted แล้วอัปเดต deleted_at ให้เป็น NULL
        if err := tx.Model(&entity.ChatSession{}).Unscoped().Where("id IN ?", req.SessionIDs).Update("deleted_at", nil).Error; err != nil {
            return fmt.Errorf("failed to restore chat sessions: %w", err)
        }

        // หากทุกอย่างสำเร็จ ให้ commit transaction
        return nil
    })

    if err != nil {
        log.Printf("Error during restore transaction: %v", err)
        c.JSON(http.StatusInternalServerError, gin.H{"error": "A failure occurred during the restoration process. " + err.Error( )})
        return
    }

	adminUserID := services.GetTokenUser(c)
    for _, sessionId := range req.SessionIDs {
        services.ActivityLog(c, 5, 14, sessionId, adminUserID)
    }

    c.JSON(http.StatusOK, gin.H{
        "status":  "success",
        "message": fmt.Sprintf("%d sessions and their related data have been restored", len(req.SessionIDs )),
    })
}
