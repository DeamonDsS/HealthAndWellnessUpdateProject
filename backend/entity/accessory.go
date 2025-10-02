package entity

import(
	"gorm.io/gorm"
)

type Accessory struct {
    gorm.Model
    Emoji string `json:"emoji" gorm:"unique;not null"`
	Name string `json:"name"`
	Description string `json:"description"`
	RequiredPoints uint `json:"required_points" gorm:"default:0"`
	Category string `json:"category"`
}
