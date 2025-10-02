package chatbot

import (
	"fmt"
	"log"

	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"gorm.io/gorm"
)

// --- Structs สำหรับ Response ---

type DashboardStatsResponse struct {
	TotalUsers       int64  `json:"total_users"`
	TotalUsersOnline int64  `json:"total_users_online"`
	ChatbotStatus    string `json:"chatbot_status"`
}

type TopKeyword struct {
	Keyword string `json:"keyword"`
	Count   int    `json:"count"`
}

type MetricsResponse struct {
	TopKeywords         []TopKeyword `json:"top_keywords"`
	UnansweredQuestions int64        `json:"unanswered_questions"`
	AvgResponseTime     float64      `json:"avg_response_time"`
}


// --- Controller Functions ---

// GetDashboardStats ดึงข้อมูลสถิติภาพรวม
func GetDashboardStats(c *gin.Context) {
	db := config.DB()
	var totalUsers int64
	db.Model(&entity.User{}).Count(&totalUsers)

	totalUsersOnline := services.CountOnlineUsers()
	chatbotStatus := services.CheckOllamaStatus()

	response := DashboardStatsResponse{
		TotalUsers:       totalUsers,
		TotalUsersOnline: int64(totalUsersOnline),
		ChatbotStatus:    chatbotStatus,
	}
	c.JSON(http.StatusOK, response )
}


func GetMetrics(c *gin.Context) {
	period := c.DefaultQuery("period", "day") // รับค่า period จาก query parameter
	db := config.DB()

	startTime, endTime := getSmartTimeRange(db, period) // ใช้ getSmartTimeRange

	log.Printf("Fetching metrics for period: %s, from %s to %s", period, startTime.Format(time.RFC3339), endTime.Format(time.RFC3339))

	var topKeywords []TopKeyword
	

	// 1. Top Keywords (ปรับปรุงการกรองเวลา)
	db.Model(&entity.ChatKeyword{}).
		Select("keyword, COUNT(keyword) as count").
		Where("created_at >= ? AND created_at < ?", startTime, endTime).
		Group("keyword").
		Order("count DESC").
		Limit(5).
		Scan(&topKeywords)

	// 2. Unanswered Questions (ปรับปรุงการกรองเวลา)
	var unansweredQuestions int64
	db.Model(&entity.ChatMessage{}).
		Where("is_unanswered = ? AND created_at >= ? AND created_at < ?", true, startTime, endTime).
		Count(&unansweredQuestions)

	// 3. Avg. Response Time (ปรับปรุงการกรองเวลา)
	var avgResponseTime float64
	// ใช้ .Select() เพื่อให้ GORM สร้าง SQL ที่ถูกต้อง
	db.Model(&entity.ChatMessage{}).
		Where("created_at >= ? AND created_at < ?", startTime, endTime).
		Where("role = ?", "assistant"). 
		Select("COALESCE(AVG(response_time), 0)"). // COALESCE ป้องกันค่า NULL ถ้าไม่มีข้อมูล
		Row().
		Scan(&avgResponseTime)

	response := MetricsResponse{
		TopKeywords:         topKeywords,
		UnansweredQuestions: unansweredQuestions,
		AvgResponseTime:     avgResponseTime,
	}
	c.JSON(http.StatusOK, response )
}


type ChartPoint struct {
	TimeLabel string `json:"time_label"`
	Count     int    `json:"count"`
}

type ChartResponse struct {
	TotalCount int64        `json:"total_count"`
	ChartData  []ChartPoint `json:"chart_data"`
}

// QueryResult เป็น struct กลางสำหรับรับผลลัพธ์จาก Raw SQL
type QueryResult struct {
	Label string `gorm:"column:label"`
	Count int    `gorm:"column:count"`
}

// --- Helper Function (สำคัญมาก) ---

// ... (Structs และ Imports คงไว้เหมือนเดิม) ...

// ⭐️⭐️⭐️ ฟังก์ชัน getTimeRange เวอร์ชันใหม่: หาข้อมูลล่าสุดเสมอ ⭐️⭐️⭐️
func getSmartTimeRange(db *gorm.DB, period string) (time.Time, time.Time) {
	var latestMessage entity.ChatMessage
	// 1. หาวันที่ของข้อความล่าสุดในตารางทั้งหมด
	db.Order("created_at desc").First(&latestMessage)

	var targetDate time.Time
	if latestMessage.ID == 0 {
		// ถ้าไม่มีข้อมูลเลย ให้ใช้วันนี้เป็นค่าเริ่มต้น
		targetDate = time.Now()
	} else {
		// ถ้ามีข้อมูล ให้ใช้วันที่ของข้อมูลล่าสุดเป็นหลัก
		targetDate = latestMessage.CreatedAt
	}

	location := targetDate.Location()

	switch period {
	case "week":
		weekday := targetDate.Weekday()
		daysToSubtract := int(weekday) - int(time.Monday)
		if daysToSubtract < 0 {
			daysToSubtract += 7
		}
		startOfWeek := time.Date(targetDate.Year(), targetDate.Month(), targetDate.Day()-daysToSubtract, 0, 0, 0, 0, location)
		endOfWeek := startOfWeek.Add(7 * 24 * time.Hour)
		return startOfWeek, endOfWeek
	case "month":
		startOfMonth := time.Date(targetDate.Year(), targetDate.Month(), 1, 0, 0, 0, 0, location)
		endOfMonth := startOfMonth.AddDate(0, 1, 0)
		return startOfMonth, endOfMonth
	default: // "day"
		startOfDay := time.Date(targetDate.Year(), targetDate.Month(), targetDate.Day(), 0, 0, 0, 0, location)
		endOfDay := startOfDay.Add(24 * time.Hour)
		return startOfDay, endOfDay
	}
}


func buildChartQuery(metric, period string) (dataQuery string, totalCountQuery string) {
	var dateGroupFormat, dateColumn, tableJoins string

	// 1. กำหนดรูปแบบการจัดกลุ่มวันที่/เวลา และคอลัมน์วันที่ที่จะใช้
	if period == "day" {
		dateGroupFormat = `DATE_FORMAT(%s, '%%H')` // จัดกลุ่มตามชั่วโมง
	} else { // "week", "month"
		dateGroupFormat = `DATE_FORMAT(%s, '%%Y-%%m-%%d')` // จัดกลุ่มตามวัน
	}

	// 2. กำหนดตาราง, การ JOIN, และคอลัมน์ที่จะนับตาม metric
	switch metric {
	case "total_sessions":
		tableJoins = "chat_sessions s"
		dateColumn = "s.created_at"
		dataQuery = fmt.Sprintf(
			`SELECT `+dateGroupFormat+` AS label, COUNT(s.id) AS count
			 FROM %s WHERE %s BETWEEN ? AND ?
			 GROUP BY label ORDER BY label;`,
			dateColumn, tableJoins, dateColumn,
		)
		totalCountQuery = fmt.Sprintf("SELECT COUNT(s.id) FROM %s WHERE %s BETWEEN ? AND ?", tableJoins, dateColumn)

	case "active_users":
		tableJoins = "chat_messages m JOIN chat_sessions s ON s.id = m.chat_session_id"
		dateColumn = "m.created_at"
		dataQuery = fmt.Sprintf(
			`SELECT `+dateGroupFormat+` AS label, COUNT(DISTINCT s.user_id) AS count
			 FROM %s WHERE %s BETWEEN ? AND ?
			 GROUP BY label ORDER BY label;`,
			dateColumn, tableJoins, dateColumn,
		)
		totalCountQuery = fmt.Sprintf("SELECT COUNT(DISTINCT s.user_id) FROM %s WHERE %s BETWEEN ? AND ?", tableJoins, dateColumn)

	// สามารถเพิ่ม metric อื่นๆ ได้ที่นี่
	// case "top_keywords":
	// ...

	default:
		return "", "" // คืนค่าว่างถ้า metric ไม่ถูกต้อง
	}

	return dataQuery, totalCountQuery
}

// generateChartTemplate สร้างข้อมูลสำหรับ Chart ให้ครบทุกช่วงเวลา (เติม 0 ในช่วงที่ไม่มีข้อมูล)
func generateChartTemplate(results []QueryResult, period string, startTime, endTime time.Time) []ChartPoint {
	dataMap := make(map[string]int)
	for _, r := range results {
		dataMap[r.Label] = r.Count
	}

	var finalChartData []ChartPoint
	if period == "day" {
		for i := 0; i < 24; i++ {
			hourTime := startTime.Add(time.Duration(i) * time.Hour)
			label := hourTime.Format("15") // Format ชั่วโมงแบบ 24h (e.g., "08", "15")
			finalChartData = append(finalChartData, ChartPoint{
				TimeLabel: hourTime.Format("Jan 02 15:00"),
				Count:     dataMap[label],
			})
		}
	} else { // "week", "month"
		for d := startTime; d.Before(endTime); d = d.AddDate(0, 0, 1) {
			label := d.Format("2006-01-02") // Format วันที่แบบ YYYY-MM-DD
			finalChartData = append(finalChartData, ChartPoint{
				TimeLabel: d.Format("Jan 02"),
				Count:     dataMap[label],
			})
		}
	}
	return finalChartData
}


// --- Controller Function (Refactored) ---

func GetChartData(c *gin.Context) {
	db := config.DB()
	period := c.DefaultQuery("period", "day")
	metric := c.DefaultQuery("metric", "total_sessions")

	// --- ส่วนที่ใช้ตรรกะเวลาเดียวกับ GetMetrics ---
	// 1. กำหนดช่วงเวลาโดยใช้ฟังก์ชัน getSmartTimeRange
	startTime, endTime := getSmartTimeRange(db, period)
	log.Printf("Chart: Fetching data for metric '%s', period '%s', from %s to %s", metric, period, startTime.Format(time.RFC3339), endTime.Format(time.RFC3339))
	// ---------------------------------------------

	// 2. สร้าง SQL Queries ตาม metric และ period
	dataQuery, totalCountQuery := buildChartQuery(metric, period)
	if dataQuery == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid metric: %s", metric )})
		return
	}

	// 3. ดึงข้อมูลจากฐานข้อมูล
	var results []QueryResult
	if err := db.Raw(dataQuery, startTime, endTime).Scan(&results).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to query chart data: " + err.Error( )})
		return
	}

	var totalCount int64
	if err := db.Raw(totalCountQuery, startTime, endTime).Scan(&totalCount).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to query total count: " + err.Error( )})
		return
	}

	// 4. สร้างข้อมูลสำหรับ Response (เติม 0 ในช่วงที่ไม่มีข้อมูล)
	chartData := generateChartTemplate(results, period, startTime, endTime)

	// 5. ส่ง Response กลับไป
	c.JSON(http.StatusOK, ChartResponse{
		TotalCount: totalCount,
		ChartData:  chartData,
	} )
}
