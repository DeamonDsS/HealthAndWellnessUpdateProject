// D:\health-and-wellness\backend\controller\chatbot\keyword_controller.go

package chatbot

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"gorm.io/gorm"
)

type KeywordController struct {
	DB *gorm.DB
}


func NewKeywordController(db *gorm.DB) *KeywordController {
	return &KeywordController{DB: db}
}


type ChatbotKeywordRequest struct {
	Keyword           string `json:"keyword" binding:"required"`
	Response          string `json:"response" binding:"required"`
	CategoryKeywordID uint   `json:"categoryKeywordId" binding:"required"`
}


func (kc *KeywordController) CreateKeyword(c *gin.Context) {
	var req ChatbotKeywordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error()})
		return
	}

	newKeyword := entity.ChatbotKeyword{
		Keyword:           req.Keyword,
		Response:          req.Response,
		CategoryKeywordID: req.CategoryKeywordID,
	}

	if err := kc.DB.Create(&newKeyword).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create keyword", "details": err.Error()})
		return
	}
	services.ActivityLog(c, 1, 15, newKeyword.ID, services.GetTokenUser(c))
	kc.DB.Preload("CategoryKeyword").First(&newKeyword, newKeyword.ID)

	c.JSON(http.StatusCreated, gin.H{"data": newKeyword})
}



func (kc *KeywordController) GetAllKeywordsForChatbot(c *gin.Context) {
	var keywords []entity.ChatbotKeyword
	if err := kc.DB.Preload("CategoryKeyword").
		Order("created_at desc").
		Find(&keywords).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch keywords", "details": err.Error()})
		return
	}

	if keywords == nil {
		keywords = []entity.ChatbotKeyword{}
	}

	c.JSON(http.StatusOK, gin.H{"data": keywords})
}

func (kc *KeywordController) UpdateKeyword(c *gin.Context) {
	keywordID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid keyword ID format"})
		return
	}

	var req ChatbotKeywordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error()})
		return
	}

	var existingKeyword entity.ChatbotKeyword
	if err := kc.DB.First(&existingKeyword, keywordID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Keyword not found"})
		return
	}

	existingKeyword.Keyword = req.Keyword
	existingKeyword.Response = req.Response
	existingKeyword.CategoryKeywordID = req.CategoryKeywordID

	if err := kc.DB.Save(&existingKeyword).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update keyword", "details": err.Error()})
		return
	}
	services.ActivityLog(c, 2, 15, existingKeyword.ID, services.GetTokenUser(c))
	// preload category กลับไปด้วย
	kc.DB.Preload("CategoryKeyword").First(&existingKeyword, existingKeyword.ID)

	c.JSON(http.StatusOK, gin.H{"data": existingKeyword})
}


// DeleteKeyword ลบ Keyword ที่ระบุด้วย ID โดยไม่กระทบกับข้อมูลอื่น
func (kc *KeywordController) DeleteKeyword(c *gin.Context) {

	keywordID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {

		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid keyword ID format"} )
		return
	}


	result := kc.DB.Unscoped().Delete(&entity.ChatbotKeyword{}, keywordID)


	if result.Error != nil {
		// หากเกิดข้อผิดพลาดระหว่างการเชื่อมต่อหรือการสั่งลบฐานข้อมูล
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "Failed to delete keyword from database",
			"details": result.Error.Error( ),
		})
		return
	}

	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Keyword not found"} )
		return
	}
	services.ActivityLog(c, 4, 15, uint(keywordID), services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Keyword deleted successfully"} )
}