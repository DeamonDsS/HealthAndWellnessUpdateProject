package entity

import (
	"gorm.io/gorm"
)


type QuizChoice struct {
	gorm.Model
	QuestionID uint   `json:"question_id"`
	ChoiceText string `json:"choice_text" gorm:"size:255;not null"`
	IsCorrect  bool   `json:"is_correct" gorm:"default:false"`
}