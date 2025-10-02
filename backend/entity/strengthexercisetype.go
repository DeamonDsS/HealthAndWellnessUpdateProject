package entity

import (
	"gorm.io/gorm"
)

type StrengthExerciseType struct {
	gorm.Model
	ID        uint   `gorm:"primaryKey"`
	Name      string `gorm:"unique;not null"` // e.g., "Bench Press"
	StrengthPicture 	 string  `json:"strength_picture"`
	BodyPart  string `json:"body_part"`       // e.g., "Chest", "Back", "Legs"
	Equipment string `json:"equipment"`       // e.g., "Barbell", "Dumbbell", "Machine"
}