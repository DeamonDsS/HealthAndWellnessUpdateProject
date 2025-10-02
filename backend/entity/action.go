package entity

import (
	"gorm.io/gorm"
)

type Action struct {
	gorm.Model
	Name   string   `json:"name"`
	NameTH string `json:"name_th"` 
}

