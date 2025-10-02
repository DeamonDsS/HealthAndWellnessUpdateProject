package entity

import (
	"gorm.io/gorm"
)

type Comment struct {
	gorm.Model
	Content   string   `json:"content"`
	ParentID  *uint     `json:"parent_id"`
	ArticleID uint     `json:"article_id"`
	UserID    uint     `json:"user_id"`
	User      User     `gorm:"foreignKey:UserID"`
	Article   Article  `gorm:"foreignKey:ArticleID"`
	Replies   []Comment `gorm:"foreignKey:ParentID"`
}