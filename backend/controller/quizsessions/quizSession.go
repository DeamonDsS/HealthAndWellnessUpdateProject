package quizsessions

import (
	"fmt"
	"log"
	"net/http"
	"time"

	"github.com/healthy/utils/access"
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

// GetAll (admin เท่านั้นที่ route)
func GetAll(c *gin.Context) {
	var sessions []entity.QuizSession
	if err := config.DB().Preload("User", access.PublicUser).Preload("Attempts").Find(&sessions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, sessions)
}

// Get - เจ้าของหรือ admin เท่านั้น
func Get(c *gin.Context) {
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
	if !access.CanAccessUser(c, session.UserID) {
		return
	}
	db.Preload("User", access.PublicUser).Preload("Attempts").First(&session, session.ID)
	c.JSON(http.StatusOK, session)
}

// GET /quiz/session/user/:id
func GetSessionByUserId(c *gin.Context) {
	uid, ok := access.RequireUserParam(c, "id")
	if !ok {
		return
	}
	var sessions []entity.QuizSession
	if err := config.DB().Preload("User", access.PublicUser).Preload("Attempts").
		Where("user_id = ?", uid).Find(&sessions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	if len(sessions) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "No sessions found"})
		return
	}
	c.JSON(http.StatusOK, sessions)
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


// HasPlayedToday
func HasPlayedToday(c *gin.Context) {
	uid, ok := access.RequireUserParam(c, "userId")
	if !ok {
		return
	}
	playedToday, err := checkUserPlayedToday(config.DB(), int(uid))
	if err != nil {
		log.Printf("Error checking if user %d played today: %v", uid, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to check user activity"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"playedToday": playedToday})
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

// HasUserAttemptedQuizList
func HasUserAttemptedQuizList(c *gin.Context) {
	userID, ok := access.RequireUserParam(c, "userId")
	if !ok {
		return
	}
	quizListID, ok := authctx.ParamID(c, "quizListId")
	if !ok {
		return
	}
	var count int64
	if err := config.DB().Model(&entity.QuizSession{}).
		Where("user_id = ? AND quiz_list_id = ? AND ended_at IS NOT NULL", userID, quizListID).
		Count(&count).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database query failed"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"has_attempted": count > 0})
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

// GetSessionsByQuizListID - user ทั่วไปไม่เห็น email, admin เห็นได้
func GetSessionsByQuizListID(c *gin.Context) {
	quizListID, ok := authctx.ParamID(c, "quizListId")
	if !ok {
		return
	}
	userSel := access.PublicUser
	if access.IsAdmin(c) {
		userSel = access.AdminUser
	}
	var sessions []entity.QuizSession
	if err := config.DB().Preload("User", userSel).
		Where("quiz_list_id = ? AND ended_at IS NOT NULL", quizListID).
		Order("created_at desc").Find(&sessions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database query failed"})
		return
	}
	c.JSON(http.StatusOK, sessions)
}