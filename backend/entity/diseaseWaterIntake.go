package entity

import (
	"gorm.io/gorm"
)

type DiseaseWaterIntake struct {
	gorm.Model

	ChronicDiseaseID uint           `json:"chronic_disease_id"`
	ChronicDisease   ChronicDisease `gorm:"foreignKey:ChronicDiseaseID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`

	// ค่าปริมาณน้ำที่แนะนำ
	MinIntakeLiters float64 `json:"min_intake_liters"` // ลิตร/วัน
	MaxIntakeLiters float64 `json:"max_intake_liters"` // ลิตร/วัน

	// หมายเหตุ / เงื่อนไขพิเศษ
	Notes string `gorm:"type:text" json:"notes"`
}