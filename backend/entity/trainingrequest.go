package entity

import (
	"gorm.io/gorm"
)


type TrainingRequest struct {
    gorm.Model
    UserID      uint       `json:"user_id"`
    User        User       `gorm:"constraint:OnUpdate:CASCADE,OnDelete:SET NULL;"` // belongs to User
    Title       string     `json:"title"`
    Description string     `json:"description"`
    StatusID    uint       `json:"status_id"`
    Status      Statuses   `gorm:"constraint:OnUpdate:CASCADE,OnDelete:SET NULL;"` // belongs to Status
}

