package quizchoices

import (
	"net/http"
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
)

type QuizChoicePayload struct {
	QuestionID uint   `json:"question_id"`
	ChoiceText string `json:"choice_text"`
	IsCorrect  bool   `json:"is_correct"`
}

func GetAll(c *gin.Context) {
	var choices []entity.QuizChoice
	db := config.DB()

	if result := db.Find(&choices); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}
	c.JSON(http.StatusOK, choices)
}

func Get(c *gin.Context) {
	id := c.Param("id")
	var choices entity.QuizChoice
	db := config.DB()

	if result := db.First(&choices, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}
	c.JSON(http.StatusOK, choices)
}

func Create(c *gin.Context) {
	var payload QuizChoicePayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	choices := entity.QuizChoice{
		QuestionID: payload.QuestionID,
		ChoiceText:     payload.ChoiceText,
		IsCorrect:   payload.IsCorrect,
	}

	db := config.DB()
	if err := db.Create(&choices).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "QuizChoices created", "data": choices})
}

func Update(c *gin.Context) {
	id := c.Param("id")
	var payload QuizChoicePayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	var choices entity.QuizChoice
	db := config.DB()
	if err := db.First(&choices, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	choices.QuestionID = payload.QuestionID
	choices.ChoiceText = payload.ChoiceText
	choices.IsCorrect = payload.IsCorrect

	if err := db.Save(&choices).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "QuizChoice updated", "data": choices})
}

func Delete(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var choices entity.QuizChoice
	if err := db.First(&choices, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	if err := db.Delete(&choices).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Deleted", "id": choices.ID})
}
