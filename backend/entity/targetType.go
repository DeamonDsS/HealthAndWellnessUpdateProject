package entity

import "gorm.io/gorm"


type TargetType struct {
    gorm.Model
    Name string `json:"name"` // เช่น "article", "comment","User",etc
    NameTH string `json:"name_th"` 
}
