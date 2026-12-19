package entity

import (
	"gorm.io/gorm"
)

type HealthTip struct {
	gorm.Model
	Title    string `json:"title"`
	Tip      string `json:"tip"`
	Point    uint   `gorm:"default:0" json:"point"`
	Category string `json:"category" gorm:"type:varchar(20);check:category IN ('nutrition','exercise','mental','sleep')"`
}