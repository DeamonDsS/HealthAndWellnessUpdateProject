
package count

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
)

// GET /article/countUnApprove
func GetArticleCountUnApprove(c *gin.Context) {
	var count int64
	db := config.DB()

	if err := db.Table("articles").Where("status_id = ?", 2).Count(&count).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to count articles"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"count": count})
}

// GET /article/countUnResolve
func GetArticleCountUnResolve(c *gin.Context) {
	var count int64
	db := config.DB()

	if err := db.Table("reports").
		Where("status_id = ? AND target_type_id = ?", 8, 1).
		Count(&count).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to count unresolved articles"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"count": count})
}

// GET /comment/countUnResolve
func GetCommentCountUnResolve(c *gin.Context) {
	var count int64
	db := config.DB()

	if err := db.Table("reports").
		Where("status_id = ? AND target_type_id = ?", 8, 6).
		Count(&count).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to count unresolved comments"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"count": count})
}