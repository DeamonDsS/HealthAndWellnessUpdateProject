package strengthexercises

import (
	"net/http"
    
	
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
)


func GetAllStrengthTypes(c *gin.Context) {
	var types []entity.StrengthExerciseType
	db := config.DB()
	if err := db.Find(&types).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, types)
}

// POST /strength-types
func CreateStrengthType(c *gin.Context) {
	var stype entity.StrengthExerciseType
	db := config.DB()
	if err := c.ShouldBindJSON(&stype); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := db.FirstOrCreate(&stype, entity.StrengthExerciseType{Name: stype.Name}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, stype)
}