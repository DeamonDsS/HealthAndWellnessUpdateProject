package quizattempts

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
)

type QuizAttemptPayload struct {
	SessionID        uint  `json:"session_id"`
	UserID           uint  `json:"user_id"`
	QuestionID       uint  `json:"question_id"`
	SelectedChoiceID *uint `json:"selected_choice_id"`
	IsCorrect        bool  `json:"is_correct"`
}

// GetAll - ดึงข้อมูล QuizAttempt ทั้งหมด
func GetAll(c *gin.Context) {
	var attempts []entity.QuizAttempt
	db := config.DB()

	if result := db.Preload("QuizSession").Preload("QuizQuestion").Preload("SelectedChoice").Find(&attempts); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}
	c.JSON(http.StatusOK, attempts)
}

// Get - ดึง QuizAttempt ตาม ID
func Get(c *gin.Context) {
	id := c.Param("id")
	var attempt entity.QuizAttempt
	db := config.DB()

	if result := db.Preload("QuizSession").Preload("QuizQuestion").Preload("SelectedChoice").First(&attempt, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}
	c.JSON(http.StatusOK, attempt)
}

// Create - สร้าง QuizAttempt ใหม่
func Create(c *gin.Context) {
	var payload QuizAttemptPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	attempt := entity.QuizAttempt{
		SessionID:        payload.SessionID,
		UserID:           payload.UserID,
		QuestionID:       payload.QuestionID,
		SelectedChoiceID: payload.SelectedChoiceID,
		IsCorrect:        payload.IsCorrect,
	}

	db := config.DB()
	if err := db.Create(&attempt).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "QuizAttempt created", "data": attempt})
}

// Update - อัปเดต QuizAttempt ตาม ID
func Update(c *gin.Context) {
	id := c.Param("id")
	var payload QuizAttemptPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	var attempt entity.QuizAttempt
	db := config.DB()
	if err := db.First(&attempt, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	attempt.SessionID = payload.SessionID
	attempt.UserID = payload.UserID
	attempt.QuestionID = payload.QuestionID
	attempt.SelectedChoiceID = payload.SelectedChoiceID
	attempt.IsCorrect = payload.IsCorrect

	if err := db.Save(&attempt).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "QuizAttempt updated", "data": attempt})
}

// Delete - ลบ QuizAttempt ตาม ID
func Delete(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var attempt entity.QuizAttempt
	if err := db.First(&attempt, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	if err := db.Delete(&attempt).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Deleted", "id": attempt.ID})
}
