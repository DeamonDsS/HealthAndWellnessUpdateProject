package entity

import (
	"gorm.io/gorm"
)

type CardioExercise struct {
	gorm.Model
	DailylogID            uint               `json:"dailylog_id"`
	Dailylog              Dailylog           `gorm:"foreignKey:DailylogID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`
	CardioExerciseTypeID  uint               `json:"cardio_exercise_type_id"`
	CardioExerciseType    CardioExerciseType `gorm:"foreignKey:CardioExerciseTypeID"`
	DurationMin           int                `json:"duration_min"`
	Calories              float64            `json:"calories"` // can auto-calculate
	
}