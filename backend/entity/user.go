package entity

import (
	"gorm.io/gorm"
)

type User struct {
	gorm.Model
	UserName   string `json:"user_name"`
	Email      string `gorm:"unique" json:"email"`
	AvatarURL  string `json:"avatar_url"`
	Password   string `json:"-"`

	IsOnline bool `gorm:"default:false" json:"is_online"`

	IsEmailVerified    bool    `gorm:"default:false" json:"is_email_verified"`
	VerificationToken  *string `gorm:"unique" json:"-"`
	ResetPasswordToken *string `gorm:"unique" json:"-"`

	RoleID uint   `json:"role_id"`
	Roles  *Roles `gorm:"foreignKey:RoleID"`
	Favorites []Article `gorm:"many2many:favorite"`
	Likes 	  []Article   `gorm:"many2many:like"`	

	ChatSessions []ChatSession `gorm:"foreignKey:UserID"` 
	AcceptPolicy bool `gorm:"default:false" json:"accept_policy"`
}


