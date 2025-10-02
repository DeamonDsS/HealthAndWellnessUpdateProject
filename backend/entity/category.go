package entity

import (
	"gorm.io/gorm"
)

type Category struct {
	gorm.Model
	Icon string `json:"icon_path"`
	Name     string  `json:"category_name"`
	Cover	string `json:"cover"`
	Articles []Article `gorm:"foreignKey:CategoryID"`
}
