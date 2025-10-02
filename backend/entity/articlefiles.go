package entity

import (
	"gorm.io/gorm"
)

type ArticleFile struct {
	gorm.Model
	FileURL   string `json:"file_url"`
	ArticleID uint   `json:"article_id"`
}


