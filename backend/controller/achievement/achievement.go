package achievement // หรือ package ที่คุณใช้เก็บ controller

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config" // Assuming same config package
	"github.com/healthy/entity" // Assuming same entity package
 )

// --- Payloads for API Input ---

// AchievementPayload defines the structure for creating or updating an Achievement.
type AchievementPayload struct {
	Name             string `json:"name" binding:"required"`
	Description      string `json:"description" binding:"required"`
	IconURL          string `json:"icon_url"`
	Points           int    `json:"points"`
	TriggerType      string `json:"trigger_type" binding:"required"`
	TriggerThreshold int    `json:"trigger_threshold" binding:"required,min=1"`
}

// --- Controller Functions ---

// CreateAchievement handles the creation of a new achievement.
// Typically used in an admin panel.
func CreateAchievement(c *gin.Context) {
	var payload AchievementPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error( )})
		return
	}

	achievement := entity.Achievement{
		Name:             payload.Name,
		Description:      payload.Description,
		IconURL:          payload.IconURL,
		Points:           payload.Points,
		TriggerType:      payload.TriggerType,
		TriggerThreshold: payload.TriggerThreshold,
	}

	db := config.DB()
	if result := db.Create(&achievement); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create achievement: " + result.Error.Error( )})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Achievement created successfully", "data": achievement} )
}

// GetAllAchievements retrieves all available achievements in the system.
func GetAllAchievements(c *gin.Context) {
	var achievements []entity.Achievement
	db := config.DB()

	if result := db.Find(&achievements); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error( )})
		return
	}

	c.JSON(http.StatusOK, achievements )
}

// GetAchievementByID retrieves a single achievement by its ID.
func GetAchievementByID(c *gin.Context) {
	id := c.Param("id")
	var achievement entity.Achievement
	db := config.DB()

	if result := db.First(&achievement, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Achievement not found"} )
		return
	}

	c.JSON(http.StatusOK, achievement )
}

// UpdateAchievement updates an existing achievement's details.
func UpdateAchievement(c *gin.Context) {
	id := c.Param("id")
	var achievement entity.Achievement
	db := config.DB()

	// First, find the achievement to ensure it exists.
	if result := db.First(&achievement, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Achievement not found"} )
		return
	}

	// Bind the payload to update.
	var payload AchievementPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error( )})
		return
	}

	// Update fields
	achievement.Name = payload.Name
	achievement.Description = payload.Description
	achievement.IconURL = payload.IconURL
	achievement.Points = payload.Points
	achievement.TriggerType = payload.TriggerType
	achievement.TriggerThreshold = payload.TriggerThreshold

	if result := db.Save(&achievement); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update achievement: " + result.Error.Error( )})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Achievement updated successfully", "data": achievement} )
}

// DeleteAchievement deletes an achievement by its ID.
// Note: This could fail if there are existing user_achievements referencing it,
// unless ON DELETE CASCADE is configured in the database.
func DeleteAchievement(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	// Using Exec to delete to avoid GORM's soft delete if you want a hard delete.
	// Or just use db.Delete(&entity.Achievement{}, id) for soft delete.
	if result := db.Delete(&entity.Achievement{}, id); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete achievement: " + result.Error.Error( )})
		return
	} else if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Achievement not found"} )
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Achievement deleted successfully", "id": id} )
}
