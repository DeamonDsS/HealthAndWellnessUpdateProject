package cardioexercises

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services/exercise"
	"github.com/healthy/utils/authctx"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type CardioPayload struct {
	DailylogID           uint `json:"dailylog_id" binding:"required"`
	CardioExerciseTypeID uint `json:"cardio_exercise_type_id" binding:"required"`
	DurationMin          int  `json:"duration_min" binding:"required,gte=1,lte=240"`
}

type cardioResponse struct {
	entity.CardioExercise
	exercise.Progress
}

func respondErr(c *gin.Context, err error) {
	switch {
	case errors.Is(err, exercise.ErrForbidden):
		c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
	case errors.Is(err, exercise.ErrDateWindow):
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
	case errors.Is(err, exercise.ErrDailyLimit):
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": err.Error(), "max_per_day_min": exercise.MaxPerDayMin})
	case errors.Is(err, gorm.ErrRecordNotFound):
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
	default:
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
	}
}

// GET /cardio/ (เฉพาะของตัวเอง)
func GetAllCardio(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	var cardios []entity.CardioExercise
	if err := config.DB().
		Joins("JOIN dailylogs d ON d.id = cardio_exercises.dailylog_id").
		Where("d.user_id = ? AND d.deleted_at IS NULL", userID).
		Preload("CardioExerciseType").Find(&cardios).Error; err != nil {
		respondErr(c, err)
		return
	}
	c.JSON(http.StatusOK, cardios)
}

// POST /cardio/
func CreateCardio(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	var p CardioPayload
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	db := config.DB()
	var cType entity.CardioExerciseType
	if err := db.First(&cType, p.CardioExerciseTypeID).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid cardio_exercise_type_id"})
		return
	}

	rec := entity.CardioExercise{
		DailylogID:           p.DailylogID,
		CardioExerciseTypeID: p.CardioExerciseTypeID,
		DurationMin:          p.DurationMin,
		Calories:             exercise.Calories(cType.CaloriePerMin, p.DurationMin), // server คำนวณเอง
	}
	prog, err := exercise.RecordEntry(db, userID, p.DailylogID, func(tx *gorm.DB) error {
		return tx.Omit(clause.Associations).Create(&rec).Error
	})
	if err != nil {
		respondErr(c, err)
		return
	}

	rec.CardioExerciseType = cType
	c.JSON(http.StatusCreated, cardioResponse{CardioExercise: rec, Progress: prog})
}

// GET /cardio/dailylog/:id
func GetCardioByDailylogID(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}

	db := config.DB()
	var dl entity.Dailylog
	if err := db.Select("id", "user_id").First(&dl, id).Error; err != nil {
		respondErr(c, err)
		return
	}
	if dl.UserID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
		return
	}

	var cardios []entity.CardioExercise
	if err := db.Preload("CardioExerciseType").Where("dailylog_id = ?", dl.ID).Find(&cardios).Error; err != nil {
		respondErr(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": cardios})
}