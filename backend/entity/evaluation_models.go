package entity

import (
	"gorm.io/gorm"
)

// EvaluationSet คือชุดของคำถามที่ใช้ในการประเมิน (โครงสร้างเดิม)
type EvaluationSet struct {
	gorm.Model
	Name        string               `gorm:"type:varchar(255);not null;unique"`
	Description string
	Questions   []EvaluationQuestion `gorm:"foreignKey:SetID"` // ✨ ใช้ SetID เหมือนเดิม
}

// EvaluationQuestion คือคำถามแต่ละข้อในชุดประเมิน (โครงสร้างเดิม)
type EvaluationQuestion struct {
	gorm.Model
	SetID    uint   // ✨ ใช้ SetID เหมือนเดิม
	Question string `gorm:"type:text;not null"`
}

// EvaluationResult เก็บผลลัพธ์ของการประเมินแต่ละครั้ง (✨ เพิ่มฟิลด์ที่จำเป็น)
type EvaluationResult struct {
	gorm.Model
	Name      string `gorm:"type:varchar(255);not null"` // ✨ เพิ่ม: สำหรับตั้งชื่อการรัน
	ModelName string `gorm:"type:varchar(255);not null"`
	Status    string `gorm:"type:varchar(50);default:'pending'"` // ✨ เพิ่ม: 'pending', 'running', 'completed'
	SetID     uint
	Set       EvaluationSet
	Responses []EvaluationResponse `gorm:"foreignKey:ResultID"` // ✨ ใช้ ResultID เหมือนเดิม
}

// EvaluationResponse เก็บคำถามและคำตอบของโมเดล (✨ เพิ่มฟิลด์ที่จำเป็น)
type EvaluationResponse struct {
	gorm.Model
	ResultID             uint
	EvaluationQuestionID uint    // ✨ เพิ่ม: เพื่ออ้างอิง ID ของคำถามต้นฉบับ
	QuestionText         string  `gorm:"type:text"` // ✨ เปลี่ยนชื่อจาก Question เพื่อความชัดเจน
	Answer               string  `gorm:"type:text"`
	ResponseTime         float64 // ✨ เพิ่ม: สำหรับเก็บเวลาตอบสนอง
	Score                int     // ✨ เพิ่ม: สำหรับเก็บคะแนน Health Score
	Route                string  // ✨ เพิ่ม: สำหรับเก็บ Route ที่ได้จาก Python
}
