package quizsessions

import (
	"fmt"
	"log"
	"net/http"
	"strconv"
	"time"

	"github.com/healthy/utils/timeutil"
	"github.com/healthy/utils/authctx"
	"github.com/healthy/services/points"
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

type QuizSessionCreatePayload struct {
	UserID     uint `json:"user_id" binding:"required"`
	QuizListID uint `json:"quiz_list_id" binding:"required"`
}

type QuizSessionStartPayload struct {
	QuizListID uint `json:"quiz_list_id" binding:"required"`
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
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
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

func Create(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	var payload QuizSessionStartPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	db := config.DB()
	var finished int64
	db.Model(&entity.QuizSession{}).
		Where("user_id = ? AND quiz_list_id = ? AND ended_at IS NOT NULL", userID, payload.QuizListID).
		Count(&finished)
	if finished > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "quiz already completed"})
		return
	}

	var quizList entity.QuizList
	if err := db.Preload("Quizs").First(&quizList, payload.QuizListID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "QuizList not found"})
		return
	}

	session := entity.QuizSession{
		UserID:         userID,
		QuizListID:     payload.QuizListID,
		TotalQuestions: uint(len(quizList.Quizs)),
	}
	if err := db.Create(&session).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	db.Preload("QuizList").First(&session, session.ID)
	c.JSON(http.StatusCreated, gin.H{"message": "QuizSession created", "data": session})
}


func Update(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	sessionID, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	db := config.DB()

	var session entity.QuizSession
	if err := db.First(&session, sessionID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}
	if session.UserID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
		return
	}
	if session.EndedAt != nil { // เรียกซ้ำได้ ไม่เปลี่ยนผล
		c.JSON(http.StatusOK, gin.H{"message": "QuizSession already finished", "data": session})
		return
	}

	// ต้องตอบครบทุกข้อก่อนปิด (ข้อที่ข้าม/หมดเวลา client ส่ง selected_choice_id เป็น null)
	var answered int64
	if err := db.Model(&entity.QuizAttempt{}).
		Where("session_id = ?", session.ID).Count(&answered).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to count attempts"})
		return
	}
	if uint(answered) < session.TotalQuestions {
		c.JSON(http.StatusConflict, gin.H{"error": "not all questions answered"})
		return
	}

	var diffs []string
	if err := db.Table("quiz_attempts AS a").
		Joins("JOIN quiz_questions q ON q.id = a.question_id").
		Where("a.session_id = ? AND a.is_correct = ? AND a.deleted_at IS NULL", session.ID, true).
		Pluck("q.difficulty", &diffs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to compute score"})
		return
	}
	var score uint
	for _, d := range diffs {
		score += points.QuizPoints(d)
	}

	now := time.Now()
	if err := db.Model(&session).Updates(map[string]interface{}{
		"score":         score,
		"correct_count": len(diffs),
		"ended_at":      now,
	}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	db.First(&session, session.ID)
	c.JSON(http.StatusOK, gin.H{"message": "QuizSession finished", "data": session})
}

// Delete - ลบ QuizSession ตาม ID
func Delete(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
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

func checkUserPlayedToday(db *gorm.DB, userID int) (bool, error) {
	start := timeutil.Today()
	end := start.AddDate(0, 0, 1)

	var count int64
	if err := db.Model(&entity.QuizSession{}).
		Where("user_id = ? AND started_at >= ? AND started_at < ?", userID, start, end).
		Count(&count).Error; err != nil {
		return false, fmt.Errorf("database query failed: %v", err)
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