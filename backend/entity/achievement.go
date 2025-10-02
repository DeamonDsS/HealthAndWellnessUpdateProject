package entity

import (
	"gorm.io/gorm"
)

// Achievement เก็บรายละเอียดของความสำเร็จแต่ละรายการ
type Achievement struct {
	gorm.Model
	Name        string `gorm:"not null" json:"name"`         // ชื่อของความสำเร็จ เช่น "นักเขียนหน้าใหม่"
	Description string `gorm:"not null" json:"description"`  // คำอธิบายเงื่อนไข เช่น "เขียนบทความแรกของคุณสำเร็จ"
	IconURL     string `json:"icon_url"`                     // URL ของไอคอนสำหรับแสดงผล
	Points      int    `gorm:"default:0" json:"points"`      // คะแนนที่จะได้รับเมื่อปลดล็อก (ถ้ามี)
	
	// ใช้สำหรับระบุประเภทของ Achievement เพื่อให้ง่ายต่อการจัดการและตรวจสอบ
	// เช่น "ARTICLE_PUBLISH", "LOGIN_STREAK", "FAVORITE_COUNT"
	TriggerType string `gorm:"not null;index" json:"trigger_type"` 
	
	// เงื่อนไขในการปลดล็อก (เก็บในรูปแบบตัวเลขเพื่อง่ายต่อการเปรียบเทียบ)
	// เช่น ถ้า TriggerType คือ "ARTICLE_PUBLISH" ค่านี้อาจจะเป็น 1 (สำหรับบทความแรก)
	// ถ้า TriggerType คือ "FAVORITE_COUNT" ค่านี้อาจจะเป็น 10 (สำหรับกด Favorite ครบ 10 ครั้ง)
	TriggerThreshold int `gorm:"default:1" json:"trigger_threshold"`
}
