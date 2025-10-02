package articlefiles

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
)

func CreateArticleFile(c *gin.Context) {
	var file entity.ArticleFile
	db := config.DB()
	if err := c.ShouldBindJSON(&file); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := db.Create(&file).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create article file"})
		return
	}
	c.JSON(http.StatusCreated, file)
}

func GetArticleFile(c *gin.Context) {
	id := c.Param("id")
	var file entity.ArticleFile
	db := config.DB()
	if err := db.First(&file, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Article file not found"})
		return
	}
	c.JSON(http.StatusOK, file)
}

func ListArticleFiles(c *gin.Context) {
	var files []entity.ArticleFile
	db := config.DB()
	if err := db.Find(&files).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch files"})
		return
	}
	c.JSON(http.StatusOK, files)
}

func UpdateArticleFile(c *gin.Context) {
	id := c.Param("id")
	var file entity.ArticleFile
	db := config.DB()
	if err := db.First(&file, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Article file not found"})
		return
	}

	var input entity.ArticleFile
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	file.FileURL = input.FileURL
	file.ArticleID = input.ArticleID

	if err := db.Save(&file).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update article file"})
		return
	}
	c.JSON(http.StatusOK, file)
}

func DeleteArticleFile(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()
	fileID, err := strconv.ParseUint(id, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	if err := db.Delete(&entity.ArticleFile{}, fileID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete article file"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Article file deleted"})
}
