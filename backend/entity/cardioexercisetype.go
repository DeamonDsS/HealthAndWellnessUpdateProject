package entity

import (
	"gorm.io/gorm"
)

type CardioExerciseType struct {
	gorm.Model
	ID               uint    `gorm:"primaryKey"`
	Name             string  `gorm:"unique;not null"` // e.g. "Running", "Jump Rope"
	CardioPicture 	 string  `json:"cardio_picture"`
	CaloriePerMin    float64 `json:"calorie_per_min"` // e.g. 12.5 kcal/min
}