package entity

import(
	"gorm.io/gorm"
)

type Leaderboard struct {
    gorm.Model
    Point       uint  `gorm:"default:0" json:"point"`
    UserID      uint `gorm:"not null;uniqueIndex" json:"user_id"`
    User        User  `gorm:"foreignKey:UserID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"user"`
    AccessoryID *uint `json:"accessory_id"`
    Accessory   *Accessory `gorm:"foreignKey:AccessoryID;constraint:OnUpdate:CASCADE,OnDelete:SET NULL" json:"accessory"`
}
