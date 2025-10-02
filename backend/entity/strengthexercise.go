package entity

import (
	"gorm.io/gorm"
)

type StrengthExercise struct {
	gorm.Model
	DailylogID             uint                 `json:"dailylog_id"`
	Dailylog               Dailylog             `gorm:"foreignKey:DailylogID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`
	StrengthExerciseTypeID uint                 `json:"strength_exercise_type_id"`
	StrengthExerciseType   StrengthExerciseType `gorm:"foreignKey:StrengthExerciseTypeID"`
	Sets                   int                  `json:"sets"`
	Reps                   int                  `json:"reps"`
	WeightKg               float64              `json:"weight_kg"`
}