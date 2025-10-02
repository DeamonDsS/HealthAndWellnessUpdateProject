// D:\health-and-wellness\backend\entity\chat_message.go

package entity

import (
	"gorm.io/gorm"
)


// 🟢 ย้าย enum มาไว้ที่นี่เพื่อให้เป็นระเบียบ
type MessageType string
const (
	RAGSuccess      MessageType = "RAG_SUCCESS"
	LLMFallback     MessageType = "LLM_FALLBACK"
	EmergencyCase   MessageType = "EMERGENCY_CASE"
	NoDataFound     MessageType = "NO_DATA_FOUND"
    UserMessage     MessageType = "USER_MESSAGE"
	WelcomeMessage  MessageType = "WELCOME_MESSAGE"
	 // --- 🟢 เพิ่ม Type ใหม่สำหรับข้อความจากแอดมิน ---
    AdminMessage    MessageType = "ADMIN_MESSAGE"
	GeneralConversation MessageType = "general_conversation" 
)

// --- 🟢 เพิ่ม Role ใหม่ ---
type MessageRole string
const (
    RoleUser      MessageRole = "user"
    RoleAssistant MessageRole = "assistant"
    RoleAdmin     MessageRole = "admin"
)



type ChatMessage struct {
	gorm.Model
	ChatSessionID uint   `gorm:"not null;index"`
	Role          MessageRole `gorm:"type:varchar(20);not null"`
	Content	       string `gorm:"type:text;not null"`
	Sources       string `gorm:"type:text"`
	Type          MessageType `gorm:"size:50;index"` // 👈 เปลี่ยน Type เป็น MessageType ที่เรากำหนด
	FeedbackStatus int `gorm:"default:0"` // 0=Not Rated, 1=Liked, -1=Disliked
	 // --- 🟢 เพิ่ม/แก้ไข Field ใหม่ ---
    Route         string  `gorm:"size:100"`      // เส้นทางที่บอทเลือก: rag_health_knowledge, emergency_contact etc.
    HealthScore   int     `gorm:"default:100"`   // คะแนน 0-100
    HealthStatus  string  `gorm:"size:20"`       // สถานะสี: Green, Yellow, Red
    AuditReasons  string  `gorm:"type:text"`     // เหตุผลที่ถูกหักคะแนน (เก็บเป็น JSON string array)
	ResponseTime  float64 `json:"response_time"` // 🟢 เพิ่ม Field นี้
    IsUnanswered  bool    `json:"is_unanswered"` // 🟢 เพิ่ม Field นี้
	Mode	bool `json:"is_mode"`
}
