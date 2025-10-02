package accessory

import (
	"net/http"
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"

)

// POST /accesorys
func CreateAccesory(c *gin.Context) {
	var accesory entity.Accessory

	if err := c.ShouldBindJSON(&accesory); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := config.DB().Create(&accesory).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create accesory"})
		return
	}

	c.JSON(http.StatusOK, accesory)
}

// GET /accesorys
func GetAllAccesorys(c *gin.Context) {
	var accesorys []entity.Accessory

	if err := config.DB().Find(&accesorys).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get accesorys"})
		return
	}

	c.JSON(http.StatusOK, accesorys)
}

// GET /accesorys/:id
func GetAccesoryByID(c *gin.Context) {
	id := c.Param("id")
	var accesory entity.Accessory

	if err := config.DB().First(&accesory, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Accesory not found"})
		return
	}

	c.JSON(http.StatusOK, accesory)
}

// PUT /accesorys/:id
func UpdateAccesory(c *gin.Context) {
	id := c.Param("id")
	var accesory entity.Accessory

	if err := config.DB().First(&accesory, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Accesory not found"})
		return
	}

	if err := c.ShouldBindJSON(&accesory); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := config.DB().Save(&accesory).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update accesory"})
		return
	}

	c.JSON(http.StatusOK, accesory)
}

// DELETE /accesorys/:id
func DeleteAccesory(c *gin.Context) {
	id := c.Param("id")
	var accesory entity.Accessory

	if err := config.DB().First(&accesory, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Accesory not found"})
		return
	}

	if err := config.DB().Delete(&accesory).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete Accessory"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Accessory deleted successfully"})
}
