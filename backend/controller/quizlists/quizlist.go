package quizlists

import (
	"net/http"

	"github.com/healthy/utils/authctx"
	"github.com/gin-gonic/gin"
	"github.com/healthy/config" 
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"gorm.io/gorm"
)

// --- Payloads for API Input ---

// QuizChoicePayload defines the structure for a choice when creating a quiz.
type QuizChoicePayload struct {
	ChoiceText string `json:"choice_text" binding:"required"`
	IsCorrect  bool   `json:"is_correct"`
}

// QuizQuestionPayload defines the structure for a question when creating a quiz.
type QuizQuestionPayload struct {
	QuestionText string              `json:"question_text" binding:"required"`
	Category     string              `json:"category"`
	Difficulty   string              `json:"difficulty"`
	Explanation  string              `json:"explanation"`
	Choices      []QuizChoicePayload `json:"choices" binding:"required,min=2"` // A question should have at least 2 choices
}

// QuizListPayload defines the structure for creating a new QuizList with all its questions and choices.
type QuizListPayload struct {
	Topic string                `json:"topic" binding:"required"`
	Brief string                `json:"brief"`
	Quizs []QuizQuestionPayload `json:"quizs" binding:"required,min=1"` // A quiz list should have at least 1 question
}

// --- Controller Functions ---

// CreateQuizList handles the creation of a new QuizList along with its questions and choices.
// It uses a transaction to ensure all data is saved or nothing is.
func CreateQuizList(c *gin.Context) {
	var payload QuizListPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error( )})
		return
	}

	// Create the main QuizList entity
	quizList := entity.QuizList{
		Topic: payload.Topic,
		Brief: payload.Brief,
	}

	// Build the question and choice entities from the payload
	for _, qp := range payload.Quizs {
		question := entity.QuizQuestion{
			QuestionText: qp.QuestionText,
			Category:     qp.Category,
			Difficulty:   qp.Difficulty,
			Explanation:  qp.Explanation,
		}
		for _, cp := range qp.Choices {
			question.Choices = append(question.Choices, entity.QuizChoice{
				ChoiceText: cp.ChoiceText,
				IsCorrect:  cp.IsCorrect,
			})
		}
		quizList.Quizs = append(quizList.Quizs, question)
	}

	db := config.DB()
	// Use a transaction to ensure atomicity. If any part fails, everything is rolled back.
	err := db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&quizList).Error; err != nil {
			return err
		}
		// The associations (Quizs and their Choices) are created automatically by GORM
		// because of the `gorm:"foreignKey"` and `gorm.Model` setup.
		return nil
	})

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create quiz list: " + err.Error( )})
		return
	}

	
	db.Preload("Quizs.Choices").First(&quizList, quizList.ID)
	services.ActivityLog(c, 1, 11, quizList.ID, services.GetTokenUser(c))
	c.JSON(http.StatusCreated, gin.H{"message": "QuizList created successfully", "data": quizList} )
}

// GetAllQuizLists retrieves all quiz lists. Questions and choices are preloaded.
func GetAllQuizLists(c *gin.Context) {
	var quizLists []entity.QuizList
	db := config.DB()

	// Preload nested associations: Quizs (questions) and their Choices.
	if result := db.Preload("Quizs.Choices").Find(&quizLists); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error( )})
		return
	}

	c.JSON(http.StatusOK, quizLists )
}

// GetQuizListByID retrieves a single quiz list by its ID, including all its questions and choices.
func GetQuizListByID(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var quizList entity.QuizList
	db := config.DB()

	// Find the quiz list and preload its questions and their choices.
	if result := db.Preload("Quizs.Choices").First(&quizList, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "QuizList not found"} )
		return
	}

	c.JSON(http.StatusOK, quizList )
}

// DeleteQuizList deletes a quiz list by its ID.
// GORM's default behavior will handle associated records based on your database's foreign key constraints.
// For a clean delete, you might need to configure cascading deletes.
func DeleteQuizList(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	db := config.DB()

	// We must first load the list to ensure it exists.
	var quizList entity.QuizList
	if err := db.First(&quizList, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "QuizList not found"} )
		return
	}

	// Note: This will only delete the quiz_list record.
	// For cascading deletes (deleting questions and choices too),
	// you should either configure it in GORM or your database schema (e.g., ON DELETE CASCADE).
	// A manual approach is to delete associations first.
	if err := db.Select("Quizs").Delete(&quizList).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete associated questions"} )
		return
	}
	services.ActivityLog(c, 4, 11, quizList.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "QuizList deleted successfully", "id": id} )
}
