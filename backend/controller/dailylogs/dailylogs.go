package dailylogs

import (
	"errors"
	"net/http"

	"fmt"
	"time"

	"github.com/healthy/utils/access" 
	"github.com/healthy/utils/authctx"
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"gorm.io/gorm"
)

// Payload for creating/updating a daily log
type DailylogPayload struct {
	UserID uint `json:"user_id"`
}


type DailyLog struct {
	gorm.Model
	UserID uint
	Date   time.Time
}

type WaterIntake struct {
	gorm.Model
	DailyLogID uint
	Amount     float64 // ml
}

// GET /dailylogs
func GetAll(c *gin.Context) {
	var logs []entity.Dailylog
	db := config.DB()

	if result := db.Preload("User").Preload("Waterintakes").Find(&logs); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, logs)
}

// GET /dailylogs/:id
func Get(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var log entity.Dailylog
	db := config.DB()

	if result := db.Preload("User").Preload("Waterintakes").First(&log, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Daily log not found"})
		return
	}
	if !access.CanAccessUser(c, log.UserID) {
		return
	}
	c.JSON(http.StatusOK, log)
}

// logDate คือจุดเดียวที่กำหนดว่า "วันนี้" ของ dailylog เป็นค่าอะไร
// คงพฤติกรรมเดิมไว้ก่อน (ยังไม่เห็น timeutil) พอยืนยัน API แล้วเปลี่ยนที่นี่ที่เดียว
// เช่น return timeutil.DateOf(t)  <- ชื่อ/signature เป็นการเดา
func logDate(t time.Time) time.Time { return t.Truncate(24 * time.Hour) }

// findOrCreateLog คืน (log, created, error) ปลอดภัยเมื่อ request มาพร้อมกัน
// (ต้องมี unique index ด้วย ดู SQL ด้านล่าง)
func findOrCreateLog(db *gorm.DB, userID uint, date time.Time) (entity.Dailylog, bool, error) {
	var log entity.Dailylog
	err := db.Where("user_id = ? AND date = ?", userID, date).First(&log).Error
	if err == nil {
		return log, false, nil
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		return log, false, err
	}
	log = entity.Dailylog{UserID: userID, Date: date}
	if err := db.Create(&log).Error; err != nil {
		// ชน unique index จาก request พร้อมกัน -> อ่านซ้ำ
		if e2 := db.Where("user_id = ? AND date = ?", userID, date).First(&log).Error; e2 == nil {
			return log, false, nil
		}
		return log, false, err
	}
	return log, true, nil
}

// POST /dailylogs
func Create(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	log, created, err := findOrCreateLog(config.DB(), userID, logDate(time.Now()))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create daily log"})
		return
	}
	status, msg := http.StatusOK, "Daily log already exists"
	if created {
		status, msg = http.StatusCreated, "Daily log created"
	}
	c.JSON(status, gin.H{"message": msg, "data": log})
}

// POST /dailylogs/ensure
func EnsureDailyLog(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	var input struct {
		Date string `json:"date"` // YYYY-MM-DD
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
		return
	}
	parsedDate, err := time.Parse("2006-01-02", input.Date)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid date format. Use YYYY-MM-DD"})
		return
	}
	// กันสร้าง log ของวันปลอม (ฟาร์มแต้มรายวัน): ยอมแค่ ±1 วันจาก "วันนี้" ของ server
	// เผื่อ client/server คนละ timezone พอรวม timezone เป็นชุดเดียวแล้วเหลือเฉพาะวันนี้ได้
	today := logDate(time.Now())
	if parsedDate.Before(today.AddDate(0, 0, -1)) || parsedDate.After(today.AddDate(0, 0, 1)) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "date out of range"})
		return
	}

	log, _, err := findOrCreateLog(config.DB(), userID, parsedDate)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create daily log"})
		return
	}
	c.JSON(http.StatusOK, log)
}

func GetTodayDailylogID(c *gin.Context) {
	if _, ok := access.RequireUserParam(c, "id"); !ok {
		return
	}
	userID := c.Param("id")
	var dailylog entity.Dailylog
	db := config.DB()

	// 1. กำหนดช่วงเวลาของ "วันนี้"
	now := time.Now()
	startOfDay := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	endOfDay := startOfDay.Add(24 * time.Hour)

	// 2. Query โดยใช้เงื่อนไข "ระหว่าง" (BETWEEN)
	// วิธีนี้จะแม่นยำที่สุด เพราะครอบคลุมเวลาตั้งแต่ 00:00:00 ถึง 23:59:59
	err := db.Where("user_id = ? AND date >= ? AND date < ?", userID, startOfDay, endOfDay).First(&dailylog).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Dailylog not found for today"} )
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"} )
		return
	}

	c.JSON(http.StatusOK, gin.H{"dailylog_id": dailylog.ID} )
}

// PUT /dailylogs/:id (admin เท่านั้นที่ route)
func Update(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var payload DailylogPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	var log entity.Dailylog
	db := config.DB()
	if err := db.First(&log, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Daily log not found"})
		return
	}
	log.UserID = payload.UserID
	if err := db.Save(&log).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update daily log"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Daily log updated", "data": log})
}

// DELETE /dailylogs/:id (admin เท่านั้นที่ route)
func Delete(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	db := config.DB()

	var log entity.Dailylog
	if err := db.First(&log, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}
	if err := db.Delete(&log).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete daily log"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Daily log deleted"})
}


func AutoCreateDailylogs() {
	db := config.DB()
	var users []entity.User

	if err := db.Find(&users).Error; err != nil {
		fmt.Println("Failed to fetch users:", err)
		return
	}

	today := time.Now().Truncate(24 * time.Hour)

	for _, user := range users {
		var existing entity.Dailylog

		err := db.Where("user_id = ? AND date = ?", user.ID, today).First(&existing).Error
		if err == nil {
			// Already exists
			continue
		}

		if err != nil && err.Error() != "record not found" {
			fmt.Printf("DB error for user %d: %v\n", user.ID, err)
			continue
		}

		newLog := entity.Dailylog{
			UserID: user.ID,
			Date:   today,
		}

		if err := db.Create(&newLog).Error; err != nil {
			fmt.Printf("Failed to create dailylog for user %d: %v\n", user.ID, err)
		} else {
			fmt.Printf("Created dailylog for user %d\n", user.ID)
		}
	}
}

func AutoCreateDailylogsFor7Days() {
	db := config.DB()
	var users []entity.User

	if err := db.Find(&users).Error; err != nil {
		fmt.Println("Failed to fetch users:", err)
		return
	}

	// Get today's date truncated to start of day
	today := time.Now().Truncate(24 * time.Hour)

	// Create logs for 7 days starting from today
	for i := 0; i < 7; i++ {
		targetDate := today.AddDate(0, 0, i)

		for _, user := range users {
			var existing entity.Dailylog

			// Check if dailylog already exists for this user and date
			err := db.Where("user_id = ? AND date = ?", user.ID, targetDate).First(&existing).Error
			if err == nil {
				// Already exists, skip
				fmt.Printf("Dailylog already exists for user %d on %s\n", user.ID, targetDate.Format("2006-01-02"))
				continue
			}

			if err != nil && err.Error() != "record not found" {
				fmt.Printf("DB error for user %d on %s: %v\n", user.ID, targetDate.Format("2006-01-02"), err)
				continue
			}

			// Create new dailylog entry
			newLog := entity.Dailylog{
				UserID: user.ID,
				Date:   targetDate,
			}

			if err := db.Create(&newLog).Error; err != nil {
				fmt.Printf("Failed to create dailylog for user %d on %s: %v\n", user.ID, targetDate.Format("2006-01-02"), err)
			} else {
				fmt.Printf("Created dailylog for user %d on %s\n", user.ID, targetDate.Format("2006-01-02"))
			}
		}
	}
}

func SeedDailyLogsAndWaterIntakes(db *gorm.DB, userID uint) error {
	today := time.Now()

	for i := 0; i < 7; i++ {
		date := today.AddDate(0, 0, -i).Truncate(24 * time.Hour)

		// Step 1: FirstOrCreate DailyLog
		var dailyLog DailyLog
		if err := db.Where("user_id = ? AND date = ?", userID, date).
			FirstOrCreate(&dailyLog, DailyLog{
				UserID: userID,
				Date:   date,
			}).Error; err != nil {
			return fmt.Errorf("error creating daily log for %s: %v", date, err)
		}

		// Step 2: FirstOrCreate WaterIntake for that DailyLog
		var water WaterIntake
		if err := db.Where("daily_log_id = ?", dailyLog.ID).
			FirstOrCreate(&water, WaterIntake{
				DailyLogID: dailyLog.ID,
				Amount:     0,
			}).Error; err != nil {
			return fmt.Errorf("error creating water intake for daily log %d: %v", dailyLog.ID, err)
		}
	}

	return nil
}

// POST /dailylogs/checked
func CheckAndCreate(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	log, created, err := findOrCreateLog(config.DB(), userID, logDate(time.Now()))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	if created {
		c.JSON(http.StatusCreated, gin.H{"message": "Daily log created successfully", "data": log})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Daily log for today already exists", "data": log})
}