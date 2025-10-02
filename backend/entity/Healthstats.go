package entity

import (
	"time"
	"gorm.io/gorm"
)

type Healthstats struct {
	gorm.Model
	Age             uint      `gorm:"not null" json:"age"`
	Bmi             float64   `json:"bmi"`
	WeightKg        float64   `gorm:"not null" json:"weight"`
	HeightCm        float64   `gorm:"not null" json:"height"`
	BodyFatPercent  uint      `json:"body_fat"`
	SystolicBP      uint      `json:"systolic"`
	DiastolicBP     uint      `json:"diastolic"`
	DateRecorded    time.Time `gorm:"not null" json:"date_recorded"`
	UserID          uint      `json:"user_id"`
	User            User      `gorm:"foreignKey:UserID;constraint:OnUpdate:CASCADE,OnDelete:SET NULL;"`
	GenderID		uint      `json:"gender_id"`
	Gender          Gender    `gorm:"foreignKey:GenderID;constraint:OnUpdate:CASCADE,OnDelete:SET NULL;"`
	// Many-to-Many relation
	ChronicDiseases []ChronicDisease `gorm:"many2many:healthstats_chronic_diseases;" json:"chronic_diseases"`
}
