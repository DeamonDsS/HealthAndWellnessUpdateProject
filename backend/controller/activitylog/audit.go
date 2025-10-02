package activitylog

import (
	"fmt"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
)

// /admin/audit-logs

func GetActivityLog(c *gin.Context) {
	db := config.DB()

	// รับ query params สำหรับ filter
	userName := c.Query("user_name")
	action := c.Query("action")
	targetTypeID := c.Query("target_type_id")
	dateFrom := c.Query("date_from")
	dateTo := c.Query("date_to")

	// รับ query params สำหรับ pagination
	page := 1
	pageSize := 50

	if p := c.Query("page"); p != "" {
		fmt.Sscanf(p, "%d", &page)
	}
	if ps := c.Query("page_size"); ps != "" {
		fmt.Sscanf(ps, "%d", &pageSize)
	}
	if page < 1 {
		page = 1
	}
	if pageSize < 1 {
		pageSize = 50
	}
	offset := (page - 1) * pageSize

	var logs []entity.ActivityLogJoin

	// สร้าง query หลัก
	query := db.Table("activity_logs AS al").
		Select(`al.id, al.user_id, al.ip_address,
	        COALESCE(u.user_name, 'anonymous') AS user_name,
	        a.name AS action,
	        al.target_type_id, t.name_th AS target_name,
	        al.target_id, al.created_at`).
		Joins("JOIN actions AS a ON a.id = al.action_id").
		Joins("JOIN target_types AS t ON al.target_type_id = t.id").
		Joins("LEFT JOIN users AS u ON u.id = al.user_id")

	// เงื่อนไขค้นหา
	if userName != "" {
		query = query.Where("u.user_name LIKE ?", "%"+userName+"%")
	}
	if action != "" {
		query = query.Where("a.name = ?", action)
	}
	if targetTypeID != "" {
		query = query.Where("al.target_type_id = ?", targetTypeID)
	}
	if dateFrom != "" && dateTo != "" {
		query = query.Where("al.created_at BETWEEN ? AND ?", dateFrom, dateTo)
	}

	// นับจำนวนทั้งหมดก่อนใช้ Limit/Offset
	var totalCount int64
	if err := query.Count(&totalCount).Error; err != nil {
		log.Println("Error counting activity logs:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถนับจำนวนข้อมูลได้"})
		return
	}

	// ดึงข้อมูลตามหน้า
	if err := query.Order("al.created_at DESC").
		Limit(pageSize).
		Offset(offset).
		Find(&logs).Error; err != nil {
		log.Println("Error fetching activity logs:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถดึงข้อมูลได้"})
		return
	}

	// ส่ง response แบบมี pagination
	c.JSON(http.StatusOK, gin.H{
		"data":        logs,
		"page":        page,
		"page_size":   pageSize,
		"total_count": totalCount,
		"total_pages": (totalCount + int64(pageSize) - 1) / int64(pageSize),
	})
}

func GetActionFrequency(c *gin.Context) {
	db := config.DB()

	type Result struct {
		Action string `json:"action"`
		Count  int    `json:"count"`
	}

	var results []Result

	err := db.Table("activity_logs AS al").
		Select("a.name AS action, COUNT(*) AS count").
		Joins("JOIN actions AS a ON a.id = al.action_id").
		Group("a.name").
		Order("count DESC").
		Scan(&results).Error

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถดึงข้อมูล action frequency ได้"})
		return
	}

	c.JSON(http.StatusOK, results)
}

func GetTargetTypeBreakdown(c *gin.Context) {
	db := config.DB()

	type Result struct {
		TargetType string `json:"target_type"`
		Count      int    `json:"count"`
	}

	var results []Result

	err := db.Table("activity_logs AS al").
		Select("t.name_th AS target_type, COUNT(*) AS count").
		Joins("JOIN target_types AS t ON al.target_type_id = t.id").
		Group("t.name_th").
		Order("count DESC").
		Scan(&results).Error

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถดึงข้อมูล target breakdown ได้"})
		return
	}

	c.JSON(http.StatusOK, results)
}

func GetRecentLogs(c *gin.Context) {
	db := config.DB()

	limit := 50
	if l := c.Query("limit"); l != "" {
		fmt.Sscanf(l, "%d", &limit)
	}

	type ActivityLogJoin struct {
		ID           uint      `json:"id"`
		UserID       uint      `json:"user_id"`
		IPAddress    string    `json:"ip_address"`
		UserName     string    `json:"user_name"`
		Action       string    `json:"action"`
		TargetTypeID uint      `json:"target_type_id"`
		TargetName   string    `json:"target_name"`
		TargetID     uint      `json:"target_id"`
		CreatedAt    time.Time `json:"created_at"`
	}

	var logs []ActivityLogJoin

	err := db.Table("activity_logs AS al").
		Select(`al.id, al.user_id, al.ip_address, u.user_name, a.name AS action,
		        al.target_type_id, t.name_th AS target_name, al.target_id, al.created_at`).
		Joins("JOIN actions AS a ON a.id = al.action_id").
		Joins("JOIN target_types AS t ON al.target_type_id = t.id").
		Joins("JOIN users AS u ON u.id = al.user_id").
		Order("al.created_at DESC").
		Limit(limit).
		Scan(&logs).Error

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถดึง recent logs ได้"})
		return
	}

	c.JSON(http.StatusOK, logs)
}
