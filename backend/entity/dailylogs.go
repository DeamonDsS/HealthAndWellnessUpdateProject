package entity

import (
	"gorm.io/gorm"
	"time"
)

type Dailylog struct {
	gorm.Model
	Date          time.Time         `gorm:"type:date;not null;uniqueIndex:idx_user_date" json:"date"`
	UserID        uint              `gorm:"not null;uniqueIndex:idx_user_date" json:"user_id"`
	User          User              `json:"user" gorm:"foreignKey:UserID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`
	Waterintakes  []Waterintake     `json:"waterintakes" gorm:"foreignKey:DailylogID"`
	Submissions   []Dailysubmission `json:"submissions" gorm:"foreignKey:DailylogID"`
}

