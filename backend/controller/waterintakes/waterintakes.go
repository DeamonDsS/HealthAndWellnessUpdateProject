package waterintakes

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"

)

// Payload for creating/updating water intake
type WaterintakePayload struct {
	Amount       uint   `json:"amount"`
	TimeLogged   string `json:"time_logged"`   // "DD-MM-YYYY HH:MM"
	DailylogID   uint   `json:"dailylog_id"`
}

type SWaterintakePayload struct {
	UserID     uint   `json:"user_id"`
	Amount     uint    `json:"amount"`
	TimeLogged string `json:"time_logged"`
}


type WaterintakeResponse struct {
	ID           uint      `json:"id"`
	Amount       uint   `json:"amount"`
	TimeLogged   time.Time `json:"time_logged"`
	DailyLogID   uint      `json:"dailylog_id"`
	DailyLogDate string    `json:"dailylog_date"`
	UserID       uint      `json:"user_id"`
}

type WaterSummary struct {
	UserID uint      `json:"user_id"`
	Date   time.Time `json:"date"`
	Amount uint      `json:"amount"`
}

const WATER_GOAL = 2500 // ml ต่อวัน

// GET /waterintakes
func GetAll(c *gin.Context) {
	var records []entity.Waterintake
	db := config.DB()

	if result := db.Preload("Dailylog").Find(&records); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, records)
}

// GET /waterintakes/:id
func Get(c *gin.Context) {
	id := c.Param("id")
	var record entity.Waterintake
	db := config.DB()

	if result := db.Preload("Dailylog").First(&record, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, record)
}


func GetByDailyLogID(c *gin.Context) {
	id := c.Param("id")
	var records []entity.Waterintake
	db := config.DB()

	if err := db.Where("dailylog_id = ?", id).Preload("Dailylog").Find(&records).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if len(records) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "No water intake found"})
		return
	}

	// Transform to response format
	var response []WaterintakeResponse
	for _, record := range records {
		r := WaterintakeResponse{
			ID:           record.ID,
			Amount:       record.Amount,
			TimeLogged:   record.TimeLogged,
			DailyLogID:   record.DailylogID,
			DailyLogDate: record.Dailylog.Date.Format("2006-01-02"),
			UserID:       record.Dailylog.UserID,
		}
		response = append(response, r)
	}

	c.JSON(http.StatusOK, response)
}


func CreateWithLog(c *gin.Context) {
	var payload SWaterintakePayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	// Parse TimeLogged
	parsedTime, err := time.Parse("02-01-2006 15:04", payload.TimeLogged)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid time format. Use DD-MM-YYYY HH:MM"})
		return
	}

	db := config.DB()

	// Check if dailylog for today exists
	var dailylog entity.Dailylog
	today := time.Now().Truncate(24 * time.Hour)

	if err := db.Where("user_id = ? AND date = ?", payload.UserID, today).First(&dailylog).Error; err != nil {
		// Create new dailylog if not found
		dailylog = entity.Dailylog{
			UserID: payload.UserID,
			Date:   today,
		}
		if err := db.Create(&dailylog).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create daily log"})
			return
		}
	}

	record := entity.Waterintake{
		Amount:     payload.Amount,
		TimeLogged: parsedTime,
		DailylogID: dailylog.ID,
	}

	if err := db.Create(&record).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create water intake record"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Water intake record created", "data": record})
}

// POST /waterintakes
func Create(c *gin.Context) {
	var payload WaterintakePayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	parsedTime, err := time.Parse("02-01-2006 15:04", payload.TimeLogged)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid time format. Use DD-MM-YYYY HH:MM"})
		return
	}

	record := entity.Waterintake{
		Amount:     payload.Amount,
		TimeLogged: parsedTime,
		DailylogID: payload.DailylogID,
	}

	db := config.DB()
	if err := db.Create(&record).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create water intake record"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Water intake record created", "data": record})
}

// PUT /waterintakes/:id
func Update(c *gin.Context) {
	id := c.Param("id")
	var payload WaterintakePayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	parsedTime, err := time.Parse("02-01-2006 15:04", payload.TimeLogged)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid time format. Use DD-MM-YYYY HH:MM"})
		return
	}

	var record entity.Waterintake
	db := config.DB()

	if err := db.First(&record, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Water intake record not found"})
		return
	}

	record.Amount = payload.Amount
	record.TimeLogged = parsedTime
	record.DailylogID = payload.DailylogID

	if err := db.Save(&record).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update water intake"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Water intake updated", "data": record})
}

// DELETE /waterintakes/:id
func Delete(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var record entity.Waterintake
	if err := db.First(&record, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	if err := db.Delete(&record).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete water intake"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Water intake record deleted"})
}

// func GetWaterIntakeStreak(c *gin.Context) {
// 	db := config.DB()

// 	// รับ user_id จาก param
// 	userID := c.Param("user_id")
// 	if userID == "" {
// 		c.JSON(http.StatusBadRequest, gin.H{"error": "user_id is required"})
// 		return
// 	}

// 	// ดึง dailylogs ของ user ตามวันที่ล่าสุด -> ย้อนหลัง
// 	var dailyLogs []entity.Dailylog
// 	if err := db.Where("user_id = ?", userID).
// 		Order("date DESC").
// 		Find(&dailyLogs).Error; err != nil {
// 		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
// 		return
// 	}

// 	streak := 0
// 	const WATER_GOAL = 2500 // ml ต่อวัน

// 	for _, log := range dailyLogs {
// 		var total int64
// 		err := db.Model(&entity.Waterintake{}).
// 			Where("dailylog_id = ?", log.ID).
// 			Select("COALESCE(SUM(amount),0)").
// 			Scan(&total).Error
// 		if err != nil {
// 			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
// 			return
// 		}

// 		if total >= WATER_GOAL {
// 			streak++
// 		} else {
// 			break
// 		}
// 	}

// 	c.JSON(http.StatusOK, gin.H{
// 		"user_id": userID,
// 		"streak":  streak,
// 	})
// }

func GetWaterIntakeStreak(c *gin.Context) {
	db := config.DB()
	userID := c.Param("user_id")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user_id is required"} )
		return
	}

	var dailyLogs []entity.Dailylog
	// ดึงข้อมูลย้อนหลังไปพอสมควร เช่น 90 วัน เพื่อจำกัดปริมาณข้อมูล
	ninetyDaysAgo := time.Now().AddDate(0, -3, 0)
	if err := db.Where("user_id = ? AND date >= ?", userID, ninetyDaysAgo).
		Order("date DESC").
		Find(&dailyLogs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch daily logs"} )
		return
	}

	if len(dailyLogs) == 0 {
		c.JSON(http.StatusOK, gin.H{"user_id": userID, "streak": 0} )
		return
	}

	streak := 0
	const WATER_GOAL = 2500

	// กำหนด "วันก่อนหน้า" ที่คาดหวัง เริ่มจาก "วันนี้"
	expectedDate := time.Now().Truncate(24 * time.Hour)

	// ตรวจสอบก่อนว่าวันล่าสุดที่บันทึกคือ "วันนี้" หรือ "เมื่อวาน" หรือไม่
	// ถ้าวันล่าสุดคือ 2 วันก่อน Streak ปัจจุบันต้องเป็น 0
	latestLogDate := dailyLogs[0].Date.Truncate(24 * time.Hour)
	yesterday := expectedDate.AddDate(0, 0, -1)

	if !latestLogDate.Equal(expectedDate) && !latestLogDate.Equal(yesterday) {
		c.JSON(http.StatusOK, gin.H{"user_id": userID, "streak": 0, "reason": "Streak broken"} )
		return
	}
    
    // ถ้าวันล่าสุดคือเมื่อวาน ให้เริ่มนับจากเมื่อวาน
    if latestLogDate.Equal(yesterday) {
        expectedDate = yesterday
    }

	for _, log := range dailyLogs {
		// ทำให้แน่ใจว่าวันที่ของ log ตรงกับวันที่คาดหวัง (ต่อเนื่องกัน)
		if !log.Date.Truncate(24 * time.Hour).Equal(expectedDate) {
			break // วันที่ไม่ต่อเนื่องกัน ให้หยุดนับทันที
		}

		var total int64
		if err := db.Model(&entity.Waterintake{}).Where("dailylog_id = ?", log.ID).Select("COALESCE(SUM(amount), 0)").Scan(&total).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to calculate water intake sum"} )
			return
		}

		if total >= WATER_GOAL {
			streak++
			// อัปเดตวันที่คาดหวังให้เป็นวันก่อนหน้า
			expectedDate = expectedDate.AddDate(0, 0, -1)
		} else {
			// ถึงแม้จะเป็นวันที่ต่อเนื่อง แต่ถ้าดื่มไม่ถึงเป้า ก็หยุด
			break
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"user_id": userID,
		"streak":  streak,
	} )
}

