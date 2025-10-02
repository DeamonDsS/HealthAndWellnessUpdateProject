package entity

import "gorm.io/gorm"

type ChatbotKeyword struct {
	gorm.Model
	Keyword    string   `gorm:"type:varchar(255);uniqueIndex;not null" json:"keyword"`
	Response   string   `gorm:"type:text;not null" json:"response"`
	CategoryKeywordID uint     `json:"categorykeywordId"`                            
	CategoryKeyword   CategoryKeyword `gorm:"foreignKey:CategoryKeywordID;references:ID" json:"category"` 
}
