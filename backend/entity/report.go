package entity

import (
	"gorm.io/gorm"
)

type Report struct {
    gorm.Model
    UserID      uint       `json:"user_id"`
    User        *User      `gorm:"foreignKey:UserID"`
    
    TargetID    uint       `json:"target_id"` 
    TargetTypeID uint      `json:"target_type_id"`
    TargetType  *TargetType `gorm:"foreignKey:TargetTypeID"`

    Reason      string     `json:"reason"`
    StatusID     uint     `json:"status_id"`
    Statuses       *Statuses  `gorm:"foreignKey:StatusID"`
}
