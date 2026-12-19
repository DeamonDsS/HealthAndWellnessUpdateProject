package entity

import (
	"gorm.io/gorm"
)

type QuizQuestion struct {
	gorm.Model
	QuestionText string       `json:"question_text" gorm:"type:text;not null"`
	Category     string       `json:"category" gorm:"size:50;default:'general'"`
	Difficulty   string       `json:"difficulty" gorm:"type:varchar(10);default:'easy';check:difficulty IN ('easy','medium','hard')"`
	Explanation  string       `json:"explanation" gorm:"type:text"`
	Choices      []QuizChoice `json:"choices" gorm:"foreignKey:QuestionID"`

	// Foreign Key field for the relationship with QuizList
	QuizListID   uint 		  `json:"quiz_list_id"`
}