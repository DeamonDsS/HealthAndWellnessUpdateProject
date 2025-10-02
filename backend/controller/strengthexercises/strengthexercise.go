package strengthexercises

import (
	"net/http"
    
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
)

// GET /strengths
func GetAllStrength(c *gin.Context) {
	var strengths []entity.StrengthExercise
	db := config.DB()
	if err := db.Preload("Type").Find(&strengths).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, strengths)
}

// POST /strengths
func CreateStrength(c *gin.Context) {
	var strength entity.StrengthExercise
	db := config.DB()
	if err := c.ShouldBindJSON(&strength); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := db.Create(&strength).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, strength)
}

func GetStrengthByDailylogID(c *gin.Context) {
	var strengths []entity.StrengthExercise
	id := c.Param("id")
	
	// Validate ID parameter
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Daily log ID is required"})
		return
	}
	
	db := config.DB()
	if err := db.Preload("StrengthExerciseType").Where("dailylog_id = ?", id).Find(&strengths).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	
	c.JSON(http.StatusOK, gin.H{"data": strengths})  // Wrapped in "data" for consistency
}
