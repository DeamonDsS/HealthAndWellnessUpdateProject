package entity

import (
	"gorm.io/gorm"
)

type ActivityLog struct {
	gorm.Model
	ActionID uint `json:"action_id"`

	TargetTypeID uint        `json:"target_type_id"`
	TargetType   *TargetType `gorm:"foreignKey:TargetTypeID"`
	TargetID  uint   `json:"target_id"`
	UserID    *uint  `json:"user_id"`
	User      *User  `gorm:"foreignKey:UserID"`
	IPAddress string `json:"ip_address"`
}
