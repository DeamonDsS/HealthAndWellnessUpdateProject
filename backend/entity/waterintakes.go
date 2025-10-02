package entity

import (
	"gorm.io/gorm"
	"time"
)

type Waterintake struct {
	gorm.Model
	Amount       uint      `json:"amount"`
	TimeLogged   time.Time `gorm:"not null" json:"time_logged"`
	DailylogID   uint      `json:"dailylog_id"`
	Dailylog     Dailylog  `gorm:"foreignKey:DailylogID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`
}