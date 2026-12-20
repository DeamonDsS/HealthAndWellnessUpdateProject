package quizattempts

import (
	"net/http"
	"errors"
	"fmt"
	"gorm.io/gorm"
	"github.com/healthy/utils/authctx"
	"github.com/healthy/services/points"
	"gorm.io/gorm/clause"
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
)

// type QuizAttemptPayload struct {
// 	SessionID        uint  `json:"session_id"`
// 	UserID           uint  `json:"user_id"`
// 	QuestionID       uint  `json:"question_id"`
// 	SelectedChoiceID *uint `json:"selected_choice_id"`
// 	IsCorrect        bool  `json:"is_correct"`
// }

type QuizAttemptPayload struct {
	SessionID        uint  `json:"session_id" binding:"required"`
	QuestionID       uint  `json:"question_id" binding:"required"`
	SelectedChoiceID *uint `json:"selected_choice_id"`
}

var (
	errForbidden       = errors.New("forbidden")
	errSessionEnded    = errors.New("session already finished")
	errBadQuestion     = errors.New("question does not belong to this session")
	errBadChoice       = errors.New("choice does not belong to this question")
	errAlreadyAnswered = errors.New("question already answered in this session")
)

type AdminQuizAttemptPayload struct {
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
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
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
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	var p QuizAttemptPayload
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	var (
		attempt         entity.QuizAttempt
		isCorrect       bool
		awarded         uint
		correctChoiceID uint
		explanation     string
	)
	err := config.DB().Transaction(func(tx *gorm.DB) error {
		var session entity.QuizSession
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&session, p.SessionID).Error; err != nil {
			return err
		}
		if session.UserID != userID {
			return errForbidden
		}
		if session.EndedAt != nil {
			return errSessionEnded
		}

		var question entity.QuizQuestion
		err := tx.Where("id = ? AND quiz_list_id = ?", p.QuestionID, session.QuizListID).First(&question).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errBadQuestion
		} else if err != nil {
			return err
		}

		var dup int64
		if err := tx.Model(&entity.QuizAttempt{}).
			Where("session_id = ? AND question_id = ?", p.SessionID, p.QuestionID).Count(&dup).Error; err != nil {
			return err
		}
		if dup > 0 {
			return errAlreadyAnswered
		}

		// server ตัดสินถูก/ผิดเอง ไม่เชื่อ is_correct จาก client
		if p.SelectedChoiceID != nil {
			var row struct{ IsCorrect bool }
			err := tx.Model(&entity.QuizChoice{}).Select("is_correct").
				Where("id = ? AND question_id = ?", *p.SelectedChoiceID, p.QuestionID).Take(&row).Error
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return errBadChoice
			} else if err != nil {
				return err
			}
			isCorrect = row.IsCorrect
		}

		// เฉลย (ส่งกลับได้เพราะตอบข้อนี้ไปแล้ว และตอบซ้ำไม่ได้)
		var correct struct{ ID uint }
		err = tx.Model(&entity.QuizChoice{}).Select("id").
			Where("question_id = ? AND is_correct = ?", question.ID, true).Take(&correct).Error
		if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
			return err
		}
		correctChoiceID = correct.ID
		explanation = question.Explanation

		attempt = entity.QuizAttempt{
			SessionID: p.SessionID, UserID: userID, QuestionID: p.QuestionID,
			SelectedChoiceID: p.SelectedChoiceID, IsCorrect: isCorrect,
		}
		if err := tx.Omit(clause.Associations).Create(&attempt).Error; err != nil {
			return err
		}

		if isCorrect {
			amt := points.QuizPoints(question.Difficulty)
			given, err := points.AwardPoints(tx, userID, amt, points.SourceQuiz, fmt.Sprintf("q%d", question.ID))
			if err != nil {
				return err
			}
			if given {
				awarded = amt
			}
		}
		return nil
	})

	switch {
	case err == nil:
		c.JSON(http.StatusCreated, gin.H{
			"data": attempt, "is_correct": isCorrect, "points_awarded": awarded,
			"correct_choice_id": correctChoiceID, "explanation": explanation,
		})
	case errors.Is(err, errForbidden):
		c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
	case errors.Is(err, errSessionEnded), errors.Is(err, errAlreadyAnswered):
		c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
	case errors.Is(err, errBadQuestion), errors.Is(err, errBadChoice):
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
	case errors.Is(err, gorm.ErrRecordNotFound):
		c.JSON(http.StatusNotFound, gin.H{"error": "session not found"})
	default:
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
	}
}

// Update - อัปเดต QuizAttempt ตาม ID
func Update(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var payload AdminQuizAttemptPayload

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
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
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
