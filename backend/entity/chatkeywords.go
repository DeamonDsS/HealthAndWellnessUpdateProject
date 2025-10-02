// D:\health-and-wellness\backend\entity\chat_keyword.go

package entity

import (
	"gorm.io/gorm"
)

type ChatKeyword struct {
	gorm.Model
	Keyword       string `gorm:"size:255;not null;index"`
	ChatSessionID uint   `gorm:"index"` // <-- แก้ไขจาก ChatLogID เป็น ChatSessionID
}
