package entity

import (
	"time"
	"gorm.io/gorm"
)

type HealthstatsLog struct {
    gorm.Model
    HealthstatsID  uint      `json:"healthstats_id"`
    Age            uint      `json:"age"`
    Bmi            float64   `json:"bmi"`
    WeightKg       float64   `json:"weight"`
    HeightCm       float64   `json:"height"`
    BodyFatPercent uint      `json:"body_fat"`
    SystolicBP     uint      `json:"systolic"`
    DiastolicBP    uint      `json:"diastolic"`
    DateRecorded   time.Time `json:"date_recorded"`
    UserID         uint      `json:"user_id"`
    GenderID       uint      `json:"gender_id"`
}