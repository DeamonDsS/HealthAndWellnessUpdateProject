package entity

import (
	"gorm.io/gorm"
)

type QuizAttempt struct {
	gorm.Model
	SessionID        uint         `json:"session_id"`
	QuizSession      QuizSession  `gorm:"foreignKey:SessionID"`
	UserID           uint         `json:"user_id"`
	User             User         `gorm:"foreignKey:UserID"`
	QuestionID       uint         `json:"question_id"`
	QuizQuestion     QuizQuestion `gorm:"foreignKey:QuestionID"`
	SelectedChoiceID *uint        `json:"selected_choice_id"`
	SelectedChoice   QuizChoice   `gorm:"foreignKey:SelectedChoiceID"`
	IsCorrect        bool         `json:"is_correct"`
}