package userachievement

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
 )

// --- Controller Functions ---

// GetMyAchievements retrieves all achievements for the currently logged-in user.
func GetMyAchievements(c *gin.Context) {
	// Assuming you have a middleware that sets the user's ID in the context.
	// Replace "userID" with the actual key you use.
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"} )
		return
	}

	var userAchievements []entity.UserAchievement
	db := config.DB()

	// Preload the associated Achievement details for a rich response.
	// This joins the user_achievements table with the achievements table.
	if result := db.Preload("Achievement").Where("user_id = ?", userID).Order("unlocked_at DESC").Find(&userAchievements); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not fetch user achievements: " + result.Error.Error( )})
		return
	}

	c.JSON(http.StatusOK, userAchievements )
}

// GetAchievementsByUserID retrieves all achievements for a specific user by their ID.
// This is useful for viewing other users' profiles.
func GetAchievementsByUserID(c *gin.Context) {
	userID := c.Param("id") // Get user ID from the URL path, e.g., /users/123/achievements
	var userAchievements []entity.UserAchievement
	db := config.DB()

	// Preload the Achievement details.
	if result := db.Preload("Achievement").Where("user_id = ?", userID).Order("unlocked_at DESC").Find(&userAchievements); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not fetch user achievements: " + result.Error.Error( )})
		return
	}

	// It's good practice to check if the user exists, but for simplicity,
	// returning an empty array is also acceptable if no achievements are found.
	if len(userAchievements) == 0 {
		// You can either return an empty list or check if the user exists and return 404.
		// Returning an empty list is often simpler.
		c.JSON(http.StatusOK, []entity.UserAchievement{} )
		return
	}

	c.JSON(http.StatusOK, userAchievements )
}
