package entity

import (
	"time"
	"gorm.io/gorm"
)

// UserAchievement บันทึกความสำเร็จที่ผู้ใช้แต่ละคนได้รับ
type UserAchievement struct {
	gorm.Model
	UserID        uint      `gorm:"not null;index" json:"user_id"`
	AchievementID uint      `gorm:"not null;index" json:"achievement_id"`
	UnlockedAt    time.Time `gorm:"not null" json:"unlocked_at"` // วันและเวลาที่ปลดล็อก

	// สร้าง Foreign Key constraints เพื่อความสัมพันธ์ที่ถูกต้อง
	User        User        `gorm:"foreignKey:UserID"`
	Achievement Achievement `gorm:"foreignKey:AchievementID"`
}
