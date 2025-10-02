package entity

import (
	"gorm.io/gorm"
)

type QuizList struct {
	gorm.Model
	Topic string         `json:"topic" gorm:"type:text;not null"` // Corrected JSON tag
	Brief string         `json:"brief" gorm:"type:text"`
	Quizs []QuizQuestion `json:"quizs" gorm:"foreignKey:QuizListID"` // Corrected foreign key
	// --- เพิ่มความสัมพันธ์ย้อนกลับ (Optional but recommended) ---
	QuizSessions []QuizSession `json:"quiz_sessions" gorm:"foreignKey:QuizListID"`
}