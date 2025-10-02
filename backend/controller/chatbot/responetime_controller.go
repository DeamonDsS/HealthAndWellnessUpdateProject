package chatbot

import (
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/entity"
)

type PerformanceAnalyticsResponse struct {
	AvgResponseTime   float64           `json:"avg_response_time"`
	ResponseTimeTrend []TrendDataPoint  `json:"response_time_trend"`
	SlowestQuestions  []SlowestQuestion `json:"slowest_questions"`
}

// TrendDataPoint เก็บข้อมูลสำหรับจุดหนึ่งบนกราฟเส้น
type TrendDataPoint struct {
	TimeLabel string  `json:"time_label"` // เช่น "14:00", "22 Sep"
	AvgTime   float64 `json:"avg_time"`
}

// SlowestQuestion เก็บข้อมูลของคำถามที่ตอบช้า
type SlowestQuestion struct {
	Question     string    `json:"question"`
	ResponseTime float64   `json:"response_time"`
	Timestamp    time.Time `json:"timestamp"`
}

// controller/chatbot/chatbot_controller.go

func (cc *EvaluationController) GetPerformanceAnalytics(c *gin.Context) {
	period := c.DefaultQuery("period", "day") // รับค่า period จาก query string, default เป็น "day"

	var timeRangeCondition string
	var timeLabelFormat string

	now := time.Now()
	switch period {
	case "week":
		timeRangeCondition = "created_at >= ?"
		timeLabelFormat = "%b %d" // Format: "Sep 22"
	case "month":
		timeRangeCondition = "created_at >= ?"
		timeLabelFormat = "%b %d" // Format: "Sep 22"
	case "year":
		timeRangeCondition = "created_at >= ?"
		timeLabelFormat = "%Y-%m" // Format: "2025-09"
	default: // "day"
		timeRangeCondition = "created_at >= ?"
		timeLabelFormat = "%H:00" // Format: "14:00"
	}

	// คำนวณวันที่เริ่มต้นตาม period
	var startTime time.Time
	switch period {
	case "week":
		startTime = now.AddDate(0, 0, -7)
	case "month":
		startTime = now.AddDate(0, -1, 0)
	case "year":
		startTime = now.AddDate(-1, 0, 0)
	default: // "day"
		startTime = now.AddDate(0, 0, -1)
	}

	baseQuery := cc.DB.Model(&entity.ChatMessage{}).
		Where("role = ?", entity.RoleAssistant).
		Where("response_time > 0").
		Where(timeRangeCondition, startTime)

	// 1. คำนวณค่าเฉลี่ย Response Time
	var avgResponseTime float64
	if err := baseQuery.Select("AVG(response_time)").Row().Scan(&avgResponseTime); err != nil {
		avgResponseTime = 0 // ถ้ามี error ให้เป็น 0
	}

	// 2. คำนวณข้อมูลแนวโน้ม (Trend)
	var trendData []TrendDataPoint
	trendQuery := cc.DB.Model(&entity.ChatMessage{}).
		Select("DATE_FORMAT(created_at, ?) as time_label, AVG(response_time) as avg_time", timeLabelFormat).
		Where("role = ?", entity.RoleAssistant).
		Where("response_time > 0").
		Where(timeRangeCondition, startTime).
		Group("time_label"). // เราใช้ "time_label" ที่นี่โดยตรง
		Order("time_label ASC")

	if err := trendQuery.Scan(&trendData).Error; err != nil {
		// เพิ่ม Log เพื่อดู Error ที่แท้จริง
		log.Printf("Error fetching trend data: %v", err) 
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch trend data"} )
		return
	}

	// 3. ดึงข้อมูลคำถามที่ช้าที่สุด 5 อันดับ
	var slowestQuestions []SlowestQuestion
	// เราต้อง Join กับข้อความของ user ก่อนหน้าเพื่อดึง "คำถาม"
	// Logic นี้อาจซับซ้อน, ในที่นี้จะใช้ Content ของ assistant ไปก่อนเพื่อความง่าย
	// หากต้องการคำถามจริงๆ ต้อง query ย้อนหลัง 1 record ที่มี role='user'
	slowestQuery := cc.DB.Model(&entity.ChatMessage{}).
		Select("content as question, response_time, created_at as timestamp").
		Where("role = ?", entity.RoleAssistant).
		Where("response_time > 0").
		Where(timeRangeCondition, startTime).
		Order("response_time DESC").
		Limit(5)

	if err := slowestQuery.Scan(&slowestQuestions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch slowest questions"})
		return
	}

	// สร้าง Response
	response := PerformanceAnalyticsResponse{
		AvgResponseTime:   avgResponseTime,
		ResponseTimeTrend: trendData,
		SlowestQuestions:  slowestQuestions,
	}

	c.JSON(http.StatusOK, response)
}
