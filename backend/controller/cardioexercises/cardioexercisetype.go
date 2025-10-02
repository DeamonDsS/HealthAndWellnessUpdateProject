package cardioexercises

import (
	"net/http"
    
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
)

type CardioExerciseType struct {
	ID         uint   `gorm:"primaryKey"`
	Name       string `gorm:"unique;not null"`
	CalPerMin  float64
}

// func GetAllCardioTypes(c *gin.Context) {
// 	var types []entity.CardioExerciseType
// 	db := config.DB()
// 	if err := db.Find(&types).Error; err != nil {
// 		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
// 		return
// 	}
// 	c.JSON(http.StatusOK, types)
// }

func GetAllCardioTypes(c *gin.Context) {
	db := config.DB()
	var types []entity.CardioExerciseType

	if err := db.Select("id", "name", "cardio_picture", "calorie_per_min").Find(&types).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, types)
}