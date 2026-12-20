package quizquestions

import (
	"net/http"
	
	"github.com/healthy/utils/authctx"
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
)

type QuizQuestionPayload struct {
	QuestionText string `json:"question_text"`
	Category     string `json:"category"`
	Difficulty   string `json:"difficulty"`
	Explanation  string `json:"explanation"`
}

type ChoicePayload struct {
    ChoiceText string `json:"choice_text"`
    IsCorrect  bool   `json:"is_correct"`
}

type QuizQuestionPayloadPlus struct {
    QuestionText string          `json:"question_text"`
    Category     string          `json:"category"`
    Difficulty   string          `json:"difficulty"`
    Explanation  string          `json:"explanation"`
    Choices      []ChoicePayload `json:"choices"`
}

func GetAll(c *gin.Context) {
	var questions []entity.QuizQuestion
	db := config.DB()

	if result := db.Preload("Choices").Find(&questions); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}
	c.JSON(http.StatusOK, questions)
}

func Get(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var question entity.QuizQuestion
	db := config.DB()

	if result := db.Preload("Choices").First(&question, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}
	c.JSON(http.StatusOK, question)
}

func Create(c *gin.Context) {
	var payload QuizQuestionPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	question := entity.QuizQuestion{
		QuestionText: payload.QuestionText,
		Category:     payload.Category,
		Difficulty:   payload.Difficulty,
		Explanation:  payload.Explanation,
	}

	db := config.DB()
	if err := db.Create(&question).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "QuizQuestion created", "data": question})
}

func CreateWithEndpoint(c *gin.Context) {
    var payload QuizQuestionPayloadPlus
    if err := c.ShouldBindJSON(&payload); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    question := entity.QuizQuestion{
        QuestionText: payload.QuestionText,
        Category:     payload.Category,
        Difficulty:   payload.Difficulty,
        Explanation:  payload.Explanation,
    }

    db := config.DB()
    if err := db.Create(&question).Error; err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    // create choices linked to this question
    for _, ch := range payload.Choices {
        choice := entity.QuizChoice{
            QuestionID: question.ID,
            ChoiceText: ch.ChoiceText,
            IsCorrect:  ch.IsCorrect,
        }
        db.Create(&choice)
    }

    // preload choices before returning
    db.Preload("Choices").First(&question, question.ID)

    c.JSON(http.StatusCreated, gin.H{"message": "QuizQuestion created", "data": question})
}

func Update(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var payload QuizQuestionPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	var question entity.QuizQuestion
	db := config.DB()
	if err := db.First(&question, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	question.QuestionText = payload.QuestionText
	question.Category = payload.Category
	question.Difficulty = payload.Difficulty
	question.Explanation = payload.Explanation

	if err := db.Save(&question).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "QuizQuestion updated", "data": question})
}

func Delete(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	db := config.DB()

	var question entity.QuizQuestion
	if err := db.First(&question, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	if err := db.Delete(&question).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Deleted", "id": question.ID})
}
