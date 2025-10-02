// File: controller/chatbot/user_chat_history_controller.go

package chatbot

import (
	"log"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"gorm.io/gorm"
 )

// ... (Structs: UserConversationItem, UserMessageItem ไม่มีการเปลี่ยนแปลง) ...
type UserConversationItem struct {
	SessionID        uint      `json:"session_id"`
	PatientName      string    `json:"patient_name"`
	PatientUserID    string    `json:"patient_user_id"`
	InitialComplaint string    `json:"initial_complaint"`
	MessageCount     int64     `json:"message_count"`
	StartedAt        time.Time `json:"started_at"`
	LastUpdated      time.Time `json:"last_updated"`
	Status           string    `json:"status"`
}

type UserMessageItem struct {
	ID             uint      `json:"ID"`
	Role           string    `json:"Role"`
	Content        string    `json:"Content"`
	CreatedAt      time.Time `json:"CreatedAt"`
	FeedbackStatus int       `json:"FeedbackStatus"`
	Sources        string    `json:"Sources,omitempty"`
}


// GetUserConversations: ดึงประวัติการสนทนาทั้งหมดสำหรับผู้ใช้ที่ล็อกอิน
// GET /api/user/chat/history
func (cc *ChatbotController) GetUserConversations(c *gin.Context) {
	userIDValue, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"} )
		return
	}
	userID, ok := userIDValue.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID format in context"} )
		return
	}

	var sessions []entity.ChatSession
	if err := cc.DB.Where("user_id = ? AND deleted_at IS NULL", userID).Order("created_at desc").Find(&sessions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not fetch user chat sessions"} )
		return
	}

	var response []UserConversationItem
	for _, s := range sessions {
		var firstMessage entity.ChatMessage
		var initialComplaint string

		// ✅ แก้ไขแล้ว: ตรวจสอบ Error กรณีไม่มีข้อความ
		err := cc.DB.Where("chat_session_id = ?", s.ID).Order("created_at asc").First(&firstMessage).Error
		if err == nil {
			decrypted, decryptErr := services.DecryptPIIForUser(cc.DB, firstMessage.Content)
			if decryptErr != nil {
				log.Printf("Warning: Could not decrypt initial complaint for session %d: %v", s.ID, decryptErr)
				initialComplaint = "[ไม่สามารถแสดงข้อมูลได้]"
			} else {
				initialComplaint = decrypted
			}
		} else if err == gorm.ErrRecordNotFound {
			initialComplaint = "(การสนทนาว่าง)"
		} else {
			log.Printf("Error fetching first message for session %d: %v", s.ID, err)
			initialComplaint = "[เกิดข้อผิดพลาด]"
		}

		var messageCount int64
		cc.DB.Model(&entity.ChatMessage{}).Where("chat_session_id = ?", s.ID).Count(&messageCount)

		var user entity.User
		cc.DB.First(&user, s.UserID)

		item := UserConversationItem{
			SessionID:        s.ID,
			PatientName:      user.UserName,
			PatientUserID:    "user_" + strconv.FormatUint(uint64(s.UserID), 10),
			InitialComplaint: initialComplaint,
			MessageCount:     messageCount,
			StartedAt:        s.CreatedAt,
			LastUpdated:      s.UpdatedAt,
			Status:           s.Status,
		}
		response = append(response, item)
	}

	if response == nil {
		response = []UserConversationItem{}
	}

	c.JSON(http.StatusOK, response )
}

// GetUserConversationMessages: ดึงข้อความทั้งหมดใน session ที่ระบุ
// (โค้ดส่วนนี้ดูเหมือนจะมีการ copy-paste ผิดพลาด ผมได้แก้ไขให้ถูกต้องตามหน้าที่ของมันแล้ว)
func (cc *ChatbotController) GetUserConversationMessages(c *gin.Context) {
	sessionIdStr := c.Param("sessionId")
	sessionId, err := strconv.ParseUint(sessionIdStr, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid session ID format"} )
		return
	}

	userIDValue, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"} )
		return
	}
	userID, ok := userIDValue.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID format in context"} )
		return
	}

	var session entity.ChatSession
	if err := cc.DB.First(&session, "id = ? AND user_id = ?", sessionId, userID).Error; err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Access denied or session not found"} )
		return
	}

	var messages []entity.ChatMessage
	if err := cc.DB.Where("chat_session_id = ?", sessionId).Order("created_at asc").Find(&messages).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not fetch messages"} )
		return
	}

	var response []UserMessageItem
	for _, msg := range messages {
		content := msg.Content
		if msg.Role == entity.RoleUser {
			decryptedContent, err := services.DecryptPIIForUser(cc.DB, msg.Content)
			if err != nil {
				log.Printf("WARNING: Failed to decrypt PII for message %d for user view. Error: %v", msg.ID, err)
				content = "[ไม่สามารถแสดงข้อมูลส่วนบุคคลได้]"
			} else {
				content = decryptedContent
			}
		}

		response = append(response, UserMessageItem{
			ID:             msg.ID,
			Role:           string(msg.Role),
			Content:        content,
			CreatedAt:      msg.CreatedAt,
			FeedbackStatus: msg.FeedbackStatus,
			Sources:        msg.Sources,
		})
	}

	if response == nil {
		response = []UserMessageItem{}
	}

	c.JSON(http.StatusOK, response )
}


// --- 👇 อัปเดตฟังก์ชันนี้ให้สมบูรณ์ ---
// DeleteUserConversation: ลบการสนทนา, ข้อความ, และ Keyword ที่เกี่ยวข้องทั้งหมด
// DELETE /api/user/chat/history/:sessionId
func (cc *ChatbotController) DeleteUserConversation(c *gin.Context) {
	sessionIdStr := c.Param("sessionId")
	sessionId, err := strconv.ParseUint(sessionIdStr, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid session ID format"} )
		return
	}

	userIDValue, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"} )
		return
	}
	userID, ok := userIDValue.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID format in context"} )
		return
	}

	var session entity.ChatSession
	if err := cc.DB.First(&session, "id = ? AND user_id = ?", sessionId, userID).Error; err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Access denied or session not found"} )
		return
	}

	// เริ่ม Transaction เพื่อลบข้อมูลทั้งหมดที่เกี่ยวข้อง
	err = cc.DB.Transaction(func(tx *gorm.DB) error {
		// 1. (ใหม่) ลบ Keyword Matches ที่เกี่ยวข้องกับ Session นี้ทั้งหมด
		// ใช้ Unscoped() เพื่อบังคับ Hard Delete
		if err := tx.Unscoped().Where("chat_session_id = ?", sessionId).Delete(&entity.ChatKeyword{}).Error; err != nil {
			log.Printf("Error hard deleting keyword matches for session %d: %v", sessionId, err)
			return err // ถ้าลบไม่สำเร็จ, transaction จะ rollback
		}

		// 2. ลบข้อความทั้งหมด (ChatMessage) ที่อยู่ใน session นี้
		if err := tx.Unscoped().Where("chat_session_id = ?", sessionId).Delete(&entity.ChatMessage{}).Error; err != nil {
			log.Printf("Error hard deleting chat messages for session %d: %v", sessionId, err)
			return err // ถ้าลบไม่สำเร็จ, transaction จะ rollback
		}

		// 3. ลบ session (ChatSession) เอง
		if err := tx.Unscoped().Delete(&entity.ChatSession{}, sessionId).Error; err != nil {
			log.Printf("Error hard deleting chat session %d: %v", sessionId, err)
			return err // ถ้าลบไม่สำเร็จ, transaction จะ rollback
		}

		// ถ้าทุกอย่างสำเร็จ, transaction จะ commit
		return nil
	})

	if err != nil {
		log.Printf("Error during hard delete transaction for session %d: %v", sessionId, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete conversation completely"} )
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Conversation deleted successfully"} )
}
