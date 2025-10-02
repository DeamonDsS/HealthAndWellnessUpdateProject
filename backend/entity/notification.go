package entity

import (
	"gorm.io/gorm"
)

type Notification struct {
	gorm.Model
	Content      string      `json:"content"`
	IsRead       bool        `json:"is_read"`
	UserID       uint        `json:"user_id"`
	User         User        `gorm:"foreignKey:UserID"`
	ReceiverID   uint        `json:"receiver_id"` 
	Receiver     User        `gorm:"foreignKey:ReceiverID"`
	TargetID     uint        `json:"target_id"`
	TargetTypeID uint        `json:"target_type_id"`
	TargetType   *TargetType `gorm:"foreignKey:TargetTypeID"`
	Link		string		  `json:"link"`
}

