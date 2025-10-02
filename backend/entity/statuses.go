package entity

import "gorm.io/gorm"

type Statuses struct {
    gorm.Model
    Name        string `json:"name"`        // เช่น "pending", "approved", "rejected"
    NameTH string `json:"name_th"` 
}
