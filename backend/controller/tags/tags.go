package tags

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"gorm.io/gorm"
)

// POST /tags
func CreateTag(c *gin.Context) {
	var tag entity.Tag
	db := config.DB()

	if err := c.ShouldBindJSON(&tag); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := db.Create(&tag).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	services.ActivityLog(c, 1, 3, tag.ID,services.GetTokenUser(c))
	c.JSON(http.StatusOK, tag)
}

// GET /tags
func GetAllTags(c *gin.Context) {
	var tags []entity.Tag
	db := config.DB()

	if err := db.Find(&tags).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, tags)
}

// PUT /tags/:id
func UpdateTag(c *gin.Context) {
	id := c.Param("id")
	var tag entity.Tag
	db := config.DB()

	if err := db.First(&tag, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tag not found"})
		return
	}

	var input entity.Tag
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	tag.Name = input.Name
	if err := db.Save(&tag).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	services.ActivityLog(c, 2, 3, tag.ID,services.GetTokenUser(c))

	c.JSON(http.StatusOK, tag)
}

// DELETE /tags/:id
func DeleteTag(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	if err := db.Delete(&entity.Tag{}, id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	idUint64, err := strconv.ParseUint(id, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID format"})
		return
	}

	iduint := uint(idUint64)
	services.ActivityLog(c, 4, 3, iduint,services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Deleted"})
}

// GET /tags/:id/articles
func GetTagByID(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var tag entity.Tag
	if err := db.First(&tag, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Tag not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		}
		return
	}

	c.JSON(http.StatusOK, tag.Articles)
}