package entity

import (
	"gorm.io/gorm"
)

type ArticleStatusLog struct {
	gorm.Model

	UserID    uint   `json:"user_id"`
	User      *User  `gorm:"foreignKey:UserID"`

	TargetID  uint   `json:"target_id"` // ID ของบทความ

	FromStatusID uint      `json:"from_status_id"`
	FromStatus   *Statuses     `gorm:"foreignKey:FromStatusID"`

	ToStatusID   uint      `json:"to_status_id"`
	ToStatus     *Statuses     `gorm:"foreignKey:ToStatusID"`

	Reason    string         `json:"reason"`
}
