package entity

import "gorm.io/gorm"

type CategoryKeyword struct {
	gorm.Model
	Name        string `gorm:"type:varchar(100);not null" json:"name"`
	Description string `gorm:"type:varchar(255)" json:"description"`
	IsSystemCategory bool `gorm:"default:false;not null" json:"IsSystemCategory"`
}
