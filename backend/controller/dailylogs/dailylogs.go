package dailylogs

import (
	"errors"
	"net/http"

	"fmt"
	"time"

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
	id := c.Param("id")
	var log entity.Dailylog
	db := config.DB()

	if result := db.Preload("User").Preload("Waterintakes").First(&log, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, log)
}

// POST /dailylogs
// func Create(c *gin.Context) {
// 	var payload DailylogPayload

// 	if err := c.ShouldBindJSON(&payload); err != nil {
// 		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
// 		return
// 	}

// 	log := entity.Dailylog{
// 		UserID: payload.UserID,
// 	}

// 	db := config.DB()
// 	if err := db.Create(&log).Error; err != nil {
// 		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create daily log"})
// 		return
// 	}

// 	c.JSON(http.StatusCreated, gin.H{"message": "Daily log created", "data": log})
// }

func Create(c *gin.Context) {
	var payload DailylogPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	today := time.Now().Truncate(24 * time.Hour) // remove time part

	log := entity.Dailylog{
		UserID: payload.UserID,
		Date:   today,
	}

	db := config.DB()
	if err := db.Create(&log).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create daily log"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Daily log created", "data": log})
}

// POST /dailylogs/ensure
func EnsureDailyLog(c *gin.Context) {
    var input struct {
        UserID uint   `json:"user_id"`
        Date   string `json:"date"` // Expected format: YYYY-MM-DD
    }

    if err := c.ShouldBindJSON(&input); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
        return
    }

    // Parse the date string to time.Time
    parsedDate, err := time.Parse("2006-01-02", input.Date)
    if err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid date format. Use YYYY-MM-DD"})
        return
    }

    var log entity.Dailylog
    db := config.DB()

    if err := db.Where("user_id = ? AND date = ?", input.UserID, parsedDate).First(&log).Error; err == nil {
        // Found existing log
        c.JSON(http.StatusOK, log)
        return
    }

    // Not found, create new one
    newLog := entity.Dailylog{
        UserID: input.UserID,
        Date:   parsedDate,
    }

    if err := db.Create(&newLog).Error; err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create daily log"})
        return
    }

    c.JSON(http.StatusOK, newLog)
}

// func GetTodayDailylogID(c *gin.Context) {
// 	userID := c.Param("id")
// 	var dailylog entity.Dailylog

// 	db := config.DB()
    
// 	// Truncate time to only keep the date
// 	today := time.Now().Format("2006-01-02")
// 	// .Truncate(24 * time.Hour)

// 	// Query for today's dailylog
// 	if err := db.Where("user_id = ? AND date = ?", userID, today).First(&dailylog).Error; err != nil {
// 		c.JSON(http.StatusNotFound, gin.H{"error": "Dailylog not found for today"})
// 		return
// 	}

// 	// Return just the ID
// 	c.JSON(http.StatusOK, gin.H{"dailylog_id": dailylog.ID})
// }

func GetTodayDailylogID(c *gin.Context) {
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

// PUT /dailylogs/:id
func Update(c *gin.Context) {
	id := c.Param("id")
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

// DELETE /dailylogs/:id
func Delete(c *gin.Context) {
	id := c.Param("id")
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


func CheckAndCreate(c *gin.Context) {
	var payload DailylogPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"} )
		return
	}

	// ตัดส่วนเวลาออก ให้เหลือแค่วันที่ (YYYY-MM-DD 00:00:00)
	today := time.Now().Truncate(24 * time.Hour)
	db := config.DB()

	var existingLog entity.Dailylog
	// ตรวจสอบว่ามี log สำหรับ user คนนี้ในวันนี้อยู่แล้วหรือยัง
	err := db.Where("user_id = ? AND date = ?", payload.UserID, today).First(&existingLog).Error

	// ตรวจสอบผลลัพธ์จากการค้นหา
	if err == nil {
		// ถ้าไม่เกิด error หมายความว่าเจอข้อมูลแล้ว
		c.JSON(http.StatusOK, gin.H{"message": "Daily log for today already exists", "data": existingLog} )
		return
	}

	// ถ้า error ไม่ใช่ 'record not found' ให้แสดงว่าเป็นปัญหาของ server
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"} )
		return
	}

	// ถ้าไม่เจอข้อมูล (gorm.ErrRecordNotFound) ให้สร้าง log ใหม่
	newLog := entity.Dailylog{
		UserID: payload.UserID,
		Date:   today,
	}

	if err := db.Create(&newLog).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create daily log"} )
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Daily log created successfully", "data": newLog} )
}

