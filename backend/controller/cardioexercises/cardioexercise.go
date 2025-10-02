package cardioexercises

import (
	"net/http"
	
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
)

// GET /cardios
func GetAllCardio(c *gin.Context) {
	var cardios []entity.CardioExercise
	db := config.DB()
	if err := db.Preload("CardioExerciseType").Find(&cardios).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, cardios)
}


// POST /cardios
func CreateCardio(c *gin.Context) {
	var cardio entity.CardioExercise
	db := config.DB()
	if err := c.ShouldBindJSON(&cardio); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := db.Create(&cardio).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, cardio)
}

func GetCardioByDailylogID(c *gin.Context) {
	var cardios []entity.CardioExercise
	id := c.Param("id")
	
	// Validate ID parameter
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Daily log ID is required"})
		return
	}
	
	db := config.DB()
	if err := db.Preload("CardioExerciseType").Where("dailylog_id = ?", id).Find(&cardios).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	
	c.JSON(http.StatusOK, gin.H{"data": cardios})  // Wrapped in "data" for consistency
}
