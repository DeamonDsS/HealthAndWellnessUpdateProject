package quizsessions

import (
	"fmt"
	"log"
	"net/http"
	"strconv"

	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"gorm.io/gorm"
)

type QuizSessionPayload struct {
	UserID         uint `json:"user_id"`
	Score          uint `json:"score"`
	TotalQuestions uint `json:"total_questions"`
	CorrectCount   uint `json:"correct_count"`
	EndedAt        string `json:"ended_at,omitempty"`
}

// 1. อัปเดต Payload ให้รับ quiz_list_id
type QuizSessionCreatePayload struct {
	UserID     uint `json:"user_id" binding:"required"`
	QuizListID uint `json:"quiz_list_id" binding:"required"`
}

type QuizSessionUpdatePayload struct {
	Score         uint   `json:"score"`
	CorrectCount  uint   `json:"correct_count"`
	EndedAt       string `json:"ended_at"` // รับเป็น string ก่อน
}

// GetAll - ดึง QuizSession ทั้งหมด
func GetAll(c *gin.Context) {
	var sessions []entity.QuizSession
	db := config.DB()

	if result := db.Preload("User").Preload("Attempts").Find(&sessions); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}
	c.JSON(http.StatusOK, sessions)
}

// Get - ดึง QuizSession ตาม ID
func Get(c *gin.Context) {
	id := c.Param("id")
	var session entity.QuizSession
	db := config.DB()

	if result := db.Preload("User").Preload("Attempts").First(&session, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}
	c.JSON(http.StatusOK, session)
}

func GetSessionByUserId(c *gin.Context) {
    id := c.Param("id")
    var sessions []entity.QuizSession // <-- slice, not struct
    db := config.DB()

    if result := db.Preload("User").Preload("Attempts").Where("user_id = ?", id).Find(&sessions); result.Error != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
        return
    }

    if len(sessions) == 0 {
        c.JSON(http.StatusNotFound, gin.H{"error": "No sessions found"})
        return
    }

    c.JSON(http.StatusOK, sessions) // return array
}

// Create - สร้าง QuizSession ใหม่
// func Create(c *gin.Context) {
// 	var payload QuizSessionPayload
// 	if err := c.ShouldBindJSON(&payload); err != nil {
// 		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
// 		return
// 	}

// 	session := entity.QuizSession{
// 		UserID:         payload.UserID,
// 		Score:          payload.Score,
// 		TotalQuestions: payload.TotalQuestions,
// 		CorrectCount:   payload.CorrectCount,
// 	}

// 	db := config.DB()
// 	if err := db.Create(&session).Error; err != nil {
// 		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
// 		return
// 	}
// 	c.JSON(http.StatusCreated, gin.H{"message": "QuizSession created", "data": session})
// }

// 2. อัปเดตฟังก์ชัน Create
func Create(c *gin.Context) {
	var payload QuizSessionCreatePayload // ใช้ Payload ใหม่
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error( )})
		return
	}

	// 3. ดึงข้อมูล QuizList เพื่อคำนวณ TotalQuestions
	var quizList entity.QuizList
	db := config.DB()
	if err := db.Preload("Quizs").First(&quizList, payload.QuizListID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "QuizList not found"} )
		return
	}

	// 4. สร้าง session object พร้อมข้อมูลที่ครบถ้วน
	session := entity.QuizSession{
		UserID:         payload.UserID,
		QuizListID:     payload.QuizListID, // <-- **สำคัญมาก**
		TotalQuestions: uint(len(quizList.Quizs)), // คำนวณจำนวนคำถามทั้งหมด
		// Score และ CorrectCount จะมี default เป็น 0 อยู่แล้ว
	}

	if err := db.Create(&session).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error( )})
		return
	}

	// Preload ข้อมูลกลับไปให้ Frontend
	db.Preload("QuizList").First(&session, session.ID)

	c.JSON(http.StatusCreated, gin.H{"message": "QuizSession created", "data": session} )
}

// Update - อัปเดต QuizSession ตาม ID
// func Update(c *gin.Context) {
// 	id := c.Param("id")
// 	var payload QuizSessionPayload

// 	if err := c.ShouldBindJSON(&payload); err != nil {
// 		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
// 		return
// 	}

// 	var session entity.QuizSession
// 	db := config.DB()
// 	if err := db.First(&session, id).Error; err != nil {
// 		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
// 		return
// 	}

// 	session.UserID = payload.UserID
// 	session.Score = payload.Score
// 	session.TotalQuestions = payload.TotalQuestions
// 	session.CorrectCount = payload.CorrectCount

	
// 	// And in your Update function, add:
// 	if payload.EndedAt != "" {
// 		if parsedTime, err := time.Parse(time.RFC3339, payload.EndedAt); err == nil {
// 			session.EndedAt = &parsedTime
// 		}
// 	}

// 	if err := db.Save(&session).Error; err != nil {
// 		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
// 		return
// 	}

// 	c.JSON(http.StatusOK, gin.H{"message": "QuizSession updated", "data": session})
// }

func Update(c *gin.Context) {
	id := c.Param("id")
	var payload QuizSessionUpdatePayload // <-- ใช้ Update Payload ใหม่

	// Bind JSON จาก body ของ request เข้ากับ payload struct
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload", "details": err.Error( )})
		return
	}

	var session entity.QuizSession
	db := config.DB()

	// ค้นหา session ที่มีอยู่จาก ID
	if err := db.First(&session, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"} )
		return
	}

	// --- 3. อัปเดตค่าจาก Payload ไปยัง session object ---
	// นี่คือส่วนที่ขาดไปในโค้ดเดิมของคุณ
	session.Score = payload.Score
	session.CorrectCount = payload.CorrectCount

	// แปลง string ของ EndedAt เป็น time.Time
	if payload.EndedAt != "" {
		if parsedTime, err := time.Parse(time.RFC3339, payload.EndedAt); err == nil {
			session.EndedAt = &parsedTime
		} else {
			// จัดการ error กรณี format เวลาไม่ถูกต้อง (optional)
			log.Printf("Warning: Could not parse EndedAt time: %v", err)
		}
	}
	// ----------------------------------------------------

	// บันทึก session object ที่อัปเดตแล้วลงฐานข้อมูล
	if err := db.Save(&session).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error( )})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "QuizSession updated", "data": session} )
}

// Delete - ลบ QuizSession ตาม ID
func Delete(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var session entity.QuizSession
	if err := db.First(&session, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	if err := db.Delete(&session).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Deleted", "id": session.ID})
}


// func HasPlayedToday(c *gin.Context) {
//     userIdStr := c.Param("userId")
// 	userID, err := strconv.Atoi(userIdStr)
// 	if err != nil || userID <= 0 {
//     c.JSON(http.StatusBadRequest, gin.H{"error": "invalid user ID"})
//     return
// 	}

//     db := config.DB()
//     today := time.Now().Format("2006-01-02") // YYYY-MM-DD

//     var count int64
//     db.Model(&entity.QuizSession{}).
//         Where("user_id = ? AND DATE(started_at) = ?", userID, today).
//         Count(&count)

//     if count > 0 {
//         c.JSON(http.StatusOK, gin.H{"playedToday": true})
//     } else {
//         c.JSON(http.StatusOK, gin.H{"playedToday": false})
//     }
// }


// HasPlayedToday checks if a user has played any quiz today
func HasPlayedToday(c *gin.Context) {
	// Extract and validate user ID
	userID, err := extractAndValidateUserID(c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "Invalid user ID",
			"message": err.Error(),
		})
		return
	}

	// Get database connection
	db := config.DB()
	if db == nil {
		log.Printf("Database connection failed for user %d", userID)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Database connection unavailable",
		})
		return
	}

	// Check if user played today
	playedToday, err := checkUserPlayedToday(db, userID)
	if err != nil {
		log.Printf("Error checking if user %d played today: %v", userID, err)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to check user activity",
		})
		return
	}

	// Return success response - simplified to match your frontend expectation
	c.JSON(http.StatusOK, gin.H{
		"playedToday": playedToday,
	})
}

// extractAndValidateUserID extracts user ID from URL parameter and validates it
func extractAndValidateUserID(c *gin.Context) (int, error) {
	userIdStr := c.Param("userId")
	if userIdStr == "" {
		return 0, fmt.Errorf("user ID parameter is required")
	}

	userID, err := strconv.Atoi(userIdStr)
	if err != nil {
		return 0, fmt.Errorf("user ID must be a valid integer: %v", err)
	}

	if userID <= 0 {
		return 0, fmt.Errorf("user ID must be greater than 0")
	}

	return userID, nil
}

// checkUserPlayedToday queries the database to check if user played today
func checkUserPlayedToday(db *gorm.DB, userID int) (bool, error) {
	// Get today's date in the database's timezone (consider using UTC)
	today := time.Now().UTC().Format("2006-01-02")
	
	var count int64
	
	// Use more robust query with explicit error handling
	result := db.Model(&entity.QuizSession{}).
		Where("user_id = ? AND DATE(started_at) = ?", userID, today).
		Count(&count)
	
	if result.Error != nil {
		return false, fmt.Errorf("database query failed: %v", result.Error)
	}

	return count > 0, nil
}

// Alternative implementation using EXISTS for better performance on large datasets
func checkUserPlayedTodayOptimized(db *gorm.DB, userID int) (bool, error) {
	today := time.Now().UTC().Format("2006-01-02")
	
	var exists bool
	result := db.Model(&entity.QuizSession{}).
		Select("1").
		Where("user_id = ? AND DATE(started_at) = ?", userID, today).
		Limit(1).
		Find(&exists)
	
	if result.Error != nil {
		return false, fmt.Errorf("database query failed: %v", result.Error)
	}

	return result.RowsAffected > 0, nil
}

// HasUserAttemptedQuizList ตรวจสอบว่า User ได้ทำ QuizList ที่ระบุไปแล้วหรือยัง
func HasUserAttemptedQuizList(c *gin.Context) {
	// 1. ดึง userID และ quizListID จาก URL
	userIDStr := c.Param("userId")
	quizListIDStr := c.Param("quizListId")

	userID, err := strconv.Atoi(userIDStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"} )
		return
	}

	quizListID, err := strconv.Atoi(quizListIDStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid quiz list ID"} )
		return
	}

	db := config.DB()
	var count int64

	// 2. [ส่วนที่แก้ไข] เพิ่มเงื่อนไข `ended_at IS NOT NULL`
	// ตรวจสอบในตาราง quiz_sessions ว่ามี record ที่ตรงกับ user_id และ quiz_list_id
	// และต้องมี ended_at (เล่นจนจบ) ด้วย
	result := db.Model(&entity.QuizSession{}).
		Where("user_id = ? AND quiz_list_id = ? AND ended_at IS NOT NULL", userID, quizListID).
		Count(&count)

	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database query failed"} )
		return
	}

	// 3. ส่งผลลัพธ์กลับไป
	// ถ้า count > 0 แสดงว่าเคยทำจบแล้ว
	c.JSON(http.StatusOK, gin.H{"has_attempted": count > 0} )
}

func GetAllForAdmin(c *gin.Context) {
	var sessions []entity.QuizSession
	db := config.DB()

	// เราดึงมาแค่ field ที่จำเป็นเพื่อลดขนาดข้อมูล
	if result := db.Select("id", "ended_at").Find(&sessions); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error( )})
		return
	}
	c.JSON(http.StatusOK, sessions )
}

// GetSessionsByQuizListID ดึงข้อมูล session ทั้งหมดที่เกี่ยวกับ quiz list ที่ระบุ
func GetSessionsByQuizListID(c *gin.Context) {
	quizListIDStr := c.Param("quizListId")
	quizListID, err := strconv.Atoi(quizListIDStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid quiz list ID"} )
		return
	}

	var sessions []entity.QuizSession
	db := config.DB()

	// ใช้ Preload("User") เพื่อดึงข้อมูลผู้ใช้มาพร้อมกัน
	// และกรองเฉพาะ session ที่ทำเสร็จแล้ว (มี ended_at)
	result := db.Preload("User").
		Where("quiz_list_id = ? AND ended_at IS NOT NULL", quizListID).
		Order("created_at desc"). // เรียงจากล่าสุดไปเก่าสุด
		Find(&sessions)

	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database query failed"} )
		return
	}

	c.JSON(http.StatusOK, sessions )
}