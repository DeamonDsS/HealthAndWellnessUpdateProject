package entity

import(
	"gorm.io/gorm"
)

type Quest struct {
    gorm.Model
    Title       string `json:"title" gorm:"not null"`
    Description string `json:"description"`
    VideoURL    string `json:"video_url" gorm:"not null"`
    Duration    uint   `json:"duration"`
    Points      uint   `json:"quest_points" gorm:"default:0"`
    DayOfWeek   uint8  `json:"day_of_week" gorm:"check:day_of_week >= 0 AND day_of_week <= 6"`
    Thumbnail   string `json:"thumbnail"`
    IsActive    bool   `json:"is_active" gorm:"default:true"`
	UserID      uint   `json:"user_id"`
	User        User   `gorm:"foreignKey:UserID"`
}
