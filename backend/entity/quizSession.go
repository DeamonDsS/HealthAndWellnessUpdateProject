package entity

import (
	"gorm.io/gorm"
	"time"
)

type QuizSession struct {
	gorm.Model
	UserID        uint          `json:"user_id"`
	User          User          `gorm:"foreignKey:UserID"`
	Score         uint          `json:"score" gorm:"default:0"`
	TotalQuestions uint         `json:"total_questions" gorm:"default:0"`
	CorrectCount  uint          `json:"correct_count" gorm:"default:0"`
	Attempts      []QuizAttempt `json:"attempts" gorm:"foreignKey:SessionID"`
	StartedAt     *gorm.DeletedAt `json:"started_at" gorm:"autoCreateTime"`
	EndedAt       *time.Time `json:"ended_at"`    // Should be *time.Time, not *gorm.DeletedAt

    // --- Fields ที่เพิ่มเข้ามา ---
	QuizListID     uint          `json:"quiz_list_id"`                 // Foreign Key ไปยัง QuizList
	QuizList       QuizList      `json:"quiz_list" gorm:"foreignKey:QuizListID"` // Relation object (omitempty to hide if not preloaded)
}

