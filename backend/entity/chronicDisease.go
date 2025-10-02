package entity

import (
	"gorm.io/gorm"
)

type ChronicDisease struct {
	gorm.Model
	Name string `gorm:"unique;not null" json:"name"`
}