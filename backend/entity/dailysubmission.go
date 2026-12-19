package entity

import (
	"gorm.io/gorm"
	"time"
)

type Dailysubmission struct {
	gorm.Model
	Type        string `json:"type" gorm:"type:varchar(10);not null;check:type IN ('exercise','food')"` // ประเภทการส่ง
	ImageURL    string   `json:"image_url" gorm:"not null"`
	Description string   `json:"description"`
	Reason      string   `json:"reason"`

	ReviewedAt  *time.Time   `json:"reviewed_at"`

	// ความสัมพันธ์กับ User
	UserID *uint `json:"user_id"` // nullable เผื่อ user ถูกลบ
	User   User  `gorm:"constraint:OnUpdate:CASCADE,OnDelete:SET NULL;"`

	// ความสัมพันธ์กับ Status
	StatusID uint     `json:"status_id" gorm:"not null"`
	Status   Statuses `gorm:"constraint:OnUpdate:CASCADE,OnDelete:RESTRICT;"`

	// ความสัมพันธ์กับ Dailylog
	DailylogID uint     `json:"dailylog_id"`
	Dailylog   Dailylog `gorm:"constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`
}
