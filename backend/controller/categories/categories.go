package categories

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
)

// POST /categories
func CreateCategory(c *gin.Context) {

	var category entity.Category
	db := config.DB()
	if err := c.ShouldBindJSON(&category); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := db.Create(&category).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	services.ActivityLog(c, 1, 5, category.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, category)
}

// GET /categories
func GetAllCategories(c *gin.Context) {
	var categories []entity.Category
	db := config.DB()
	if err := db.Find(&categories).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, categories)
}

// GET /categories/:id
func GetCategoryByID(c *gin.Context) {
	id := c.Param("id")
	var category entity.Category
	db := config.DB()

	if err := db.First(&category, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Category not found"})
		return
	}
	c.JSON(http.StatusOK, category)
}

// PUT /categories/:id
func UpdateCategory(c *gin.Context) {
	id := c.Param("id")
	var category entity.Category
	db := config.DB()

	if err := db.First(&category, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Category not found"})
		return
	}

	var input entity.Category
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	category.Name = input.Name
	category.Icon = input.Icon
	category.Cover = input.Cover

	if err := db.Save(&category).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	services.ActivityLog(c, 2, 5, category.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, category)
}

// DELETE /categories/:id
func DeleteCategory(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	if err := db.Delete(&entity.Category{}, id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	idUint64, err := strconv.ParseUint(id, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID format"})
		return
	}

	iduint := uint(idUint64)

	services.ActivityLog(c, 3, 6, iduint, services.GetTokenUser(c))

	c.JSON(http.StatusOK, gin.H{"message": "Category deleted"})
}
