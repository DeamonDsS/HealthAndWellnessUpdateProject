package strengthexercises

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

type StrengthPayload struct {
	DailylogID             uint    `json:"dailylog_id" binding:"required"`
	StrengthExerciseTypeID uint    `json:"strength_exercise_type_id" binding:"required"`
	Sets                   int     `json:"sets" binding:"required,gte=1,lte=20"`
	Reps                   int     `json:"reps" binding:"required,gte=1,lte=100"`
	WeightKg               float64 `json:"weight_kg" binding:"gte=0,lte=500"` // 0 = น้ำหนักตัว
}

type strengthResponse struct {
	entity.StrengthExercise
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

// GET /strength/
func GetAllStrength(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	var strengths []entity.StrengthExercise
	if err := config.DB().
		Joins("JOIN dailylogs d ON d.id = strength_exercises.dailylog_id").
		Where("d.user_id = ? AND d.deleted_at IS NULL", userID).
		Preload("StrengthExerciseType").Find(&strengths).Error; err != nil {
		respondErr(c, err)
		return
	}
	c.JSON(http.StatusOK, strengths)
}

// POST /strength/
func CreateStrength(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	var p StrengthPayload
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	db := config.DB()
	var sType entity.StrengthExerciseType
	if err := db.First(&sType, p.StrengthExerciseTypeID).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid strength_exercise_type_id"})
		return
	}

	rec := entity.StrengthExercise{
		DailylogID:             p.DailylogID,
		StrengthExerciseTypeID: p.StrengthExerciseTypeID,
		Sets:                   p.Sets,
		Reps:                   p.Reps,
		WeightKg:               p.WeightKg,
	}
	prog, err := exercise.RecordEntry(db, userID, p.DailylogID, func(tx *gorm.DB) error {
		return tx.Omit(clause.Associations).Create(&rec).Error
	})
	if err != nil {
		respondErr(c, err)
		return
	}

	rec.StrengthExerciseType = sType
	c.JSON(http.StatusCreated, strengthResponse{StrengthExercise: rec, Progress: prog})
}

// GET /strength/dailylog/:id
func GetStrengthByDailylogID(c *gin.Context) {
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

	var strengths []entity.StrengthExercise
	if err := db.Preload("StrengthExerciseType").Where("dailylog_id = ?", dl.ID).Find(&strengths).Error; err != nil {
		respondErr(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": strengths})
}