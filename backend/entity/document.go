package entity

import (
	"gorm.io/gorm"
)

type Document struct {
	gorm.Model
	Filename string `gorm:"size:255;uniqueIndex;not null"`
	Category string `gorm:"size:100"`
}
