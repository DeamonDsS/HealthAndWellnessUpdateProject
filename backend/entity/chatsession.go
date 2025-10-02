// D:\health-and-wellness\backend\entity\chat_session.go  (แนะนำให้เปลี่ยนชื่อไฟล์ด้วย)

package entity

import (
	"gorm.io/gorm"
)



type ChatSession struct {
	gorm.Model
	UserID    uint  `gorm:"not null;index"` // 👈 ทำให้เป็น not null เพื่อบังคับว่าทุก Session ต้องมีเจ้าของ
	User      *User `gorm:"foreignKey:UserID"`
	IsHelpful *bool 
	// --- 🟢 เพิ่ม Field ใหม่ ---
    Status          string `gorm:"size:50;default:'Pending';index"` // สถานะ: Pending, Resolved, Critical
    LowestHealthScore int    `gorm:"default:100"` // เปลี่ยนชื่อและกำหนดค่าเริ่มต้นเป็น 100
	Messages []ChatMessage `gorm:"foreignKey:ChatSessionID"`
	Keywords []ChatKeyword `gorm:"foreignKey:ChatSessionID"`
}

