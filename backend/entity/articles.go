package entity

import (
	"gorm.io/gorm"
)

type Article struct {
	gorm.Model
	ViewsCount  int64 	    `json:"views_count" gorm:"default:0"`
	LikeCount   int64	    `json:"like_count" gorm:"default:0"`
	ShareCount   int64	    `json:"share_count" gorm:"default:0"`
	Comments    []Comment   `gorm:"foreignKey:ArticleID"`
	Favorites   []User      `gorm:"many2many:favorite"`	
	Likes 		[]User      `gorm:"many2many:like"`	
	UserID      uint        `json:"user_id"`
	User        User        `gorm:"foreignKey:UserID"`
	
	Title       string      `json:"title"`
	Description string      `json:"description"`
	CoverURL    string      `json:"cover_url"`
	Contents    string      `json:"contents"`
	CategoryID  uint        `json:"category_id"`
	Category    *Category   `gorm:"foreignKey:CategoryID"`
	StatusID    uint        `json:"status_id"`
	Status      *Statuses   `gorm:"foreignKey:StatusID"`
	Tags        []Tag       `gorm:"many2many:article_tags"`
	Files       []ArticleFile     `gorm:"foreignKey:ArticleID;"`
}
