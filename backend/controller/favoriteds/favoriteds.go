package favoriteds

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
)

// POST /articles/:id/favorite
func FavoriteArticle(c *gin.Context) {
	claims := c.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID
	db := config.DB()

	articleIDParam := c.Param("id")
	articleID, err := strconv.ParseUint(articleIDParam, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid article ID"})
		return
	}

	var user entity.User
	if err := db.Preload("Favorites").First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	var article entity.Article
	if err := db.First(&article, articleID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Article not found"})
		return
	}

	for _, fav := range user.Favorites {
		if fav.ID == uint(articleID) {
			c.JSON(http.StatusConflict, gin.H{"error": "Article already favorited"})
			return
		}
	}

	if err := db.Model(&user).Association("Favorites").Append(&article); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to favorite article"})
		return
	}
	services.ActivityLog(c, 12, 1, article.ID,services.GetTokenUser(c))

	c.JSON(http.StatusOK, gin.H{"message": "Article favorited"})
}

// GET /user/favorites/:id
func HasUserFavoritedArticle(c *gin.Context) {
	claims := c.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID
	articleID := c.Param("id")

	var count int64
	db := config.DB()

	err := db.Table("favorite").
		Where("user_id = ? AND article_id = ?", userID, articleID).
		Count(&count).Error

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"favorited": count > 0})

}

// DELETE /articles/:id/unfavorite
func UnfavoriteArticle(c *gin.Context) {
	claims := c.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID
	articleIDParam := c.Param("id")
	articleID, _ := strconv.ParseUint(articleIDParam, 10, 32)
	db := config.DB()

	var user entity.User
	if err := db.Preload("Favorites").First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	var article entity.Article
	if err := db.First(&article, articleID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Article not found"})
		return
	}

	if err := db.Model(&user).Association("Favorites").Delete(&article); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to unfavorite article"})
		return
	}

		services.ActivityLog(c, 14, 1, article.ID,services.GetTokenUser(c))

	c.JSON(http.StatusOK, gin.H{"message": "Article unfavorited"})
}

type FavoriteArticleView struct {
	ArticleID uint   `json:"article_id"`
	Title     string `json:"title"`
	CoverURL  string `json:"cover_url"`
	LikeCount int    `json:"like_count"`
	Description     string `json:"description"`
}

func MyFavoritedArticle(c *gin.Context) {
	// ดึง userID จาก JWT claims
	claims := c.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID

	db := config.DB()

	var favorites []FavoriteArticleView

	// Query ด้วย GORM แบบมืออาชีพ
	err := db.Table("favorite").
		Select(`
			articles.id AS article_id,
			articles.title,
			articles.cover_url,
			articles.like_count,
			articles.description
		`).
		Joins("JOIN articles ON articles.id = favorite.article_id").
		Where("favorite.user_id = ?", userID).
		Scan(&favorites).Error

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "ไม่สามารถดึงรายการโปรดได้",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"favorites": favorites,
	})
}
