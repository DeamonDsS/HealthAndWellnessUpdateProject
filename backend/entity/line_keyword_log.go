// entity/line_keyword_log.go - เพิ่ม IsEmergency field
package entity

import (
    "time"
    "gorm.io/gorm"
)

type LineKeywordLog struct {
    ID          uint      `gorm:"primarykey" json:"id"`
    LineUserID  string    `gorm:"index;size:255" json:"line_user_id"`     // LINE User ID
    Keyword     string    `gorm:"type:text" json:"keyword"`               // คำถาม/คีย์เวิร์ดที่ผู้ใช้พิมพ์
    IsEmergency bool      `gorm:"default:false;index" json:"is_emergency"` // ⭐️ เพิ่มฟิลด์นี้ ⭐️
    Timestamp   time.Time `json:"timestamp"`                              // เวลาที่ถาม
    CreatedAt   time.Time `json:"created_at"`
    UpdatedAt   time.Time `json:"updated_at"`
    DeletedAt   gorm.DeletedAt `gorm:"index" json:"deleted_at,omitempty"`
}

// TableName กำหนดชื่อตารางในฐานข้อมูล
func (LineKeywordLog) TableName() string {
    return "line_keyword_logs"
}