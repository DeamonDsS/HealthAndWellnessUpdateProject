package entity

import (
	"gorm.io/gorm"
)

type Point struct {
	gorm.Model
	Point 		uint `gorm:"default:0" json:"point"`
	UserID 	    uint `gorm:"not null" json:"user_id"`
	User        User `gorm:"foreignKey:UserID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"` // cascade delete
}