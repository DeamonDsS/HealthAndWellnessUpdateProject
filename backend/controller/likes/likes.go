package likes

import (
	"errors"
	"fmt"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"gorm.io/gorm"
)

// POST /articles/:id/like
func LikeArticle(c *gin.Context) {
	// ดึง user จาก middleware หรือ JWT
	claims := c.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID
	db := config.DB()
	// ดึง article ID จาก path
	articleIDParam := c.Param("id")
	articleID, err := strconv.ParseUint(articleIDParam, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid article ID"})
		return
	}

	var user entity.User
	if err := db.Preload("Likes").First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	var article entity.Article
	if err := db.First(&article, articleID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Article not found"})
		return
	}

	// ตรวจสอบว่าเคย like ไปแล้วหรือยัง
	for _, likedArticle := range user.Likes {
		if likedArticle.ID == uint(articleID) {
			c.JSON(http.StatusConflict, gin.H{"error": "Article already liked"})
			return
		}
	}

	// เพิ่ม Like
	if err := db.Model(&user).Association("Likes").Append(&article); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to like article"})
		return
	}

	db.Model(&article).UpdateColumn("like_count", gorm.Expr("like_count + ?", 1))

	services.ActivityLog(c, 11, 1, article.ID, &userID)

	c.JSON(http.StatusOK, gin.H{"message": "Article liked"})
}

func ShareCountIncrement(c *gin.Context) {
	articleIDParam := c.Param("id")
	articleID, err := strconv.ParseUint(articleIDParam, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid article ID"})
		return
	}

	db := config.DB()
	var article entity.Article
	if err := db.First(&article, articleID).Error; err != nil {

		c.JSON(http.StatusNotFound, gin.H{"error": "Article not found"})
		return
	}
	db.Model(&article).UpdateColumn("share_count", gorm.Expr("share_count + ?", 1))
	c.JSON(http.StatusOK, gin.H{"message": "Article share count incremented"})
}

// GET /user/liked/:id
func HasUserLikedArticle(c *gin.Context) {
	claims := c.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID
	articleID := c.Param("id")

	var count int64
	db := config.DB()

	err := db.Table("like"). // ตาราง many2many ที่ GORM สร้าง
					Where("user_id = ? AND article_id = ?", userID, articleID).
					Count(&count).Error

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	if count > 0 {
		c.JSON(http.StatusOK, gin.H{"liked": true})
	} else {
		c.JSON(http.StatusOK, gin.H{"liked": false})
	}
}

// DELETE /articles/:id/unlike
func UnlikeArticle(c *gin.Context) {
	claims := c.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID
	articleIDParam := c.Param("id")
	articleID, _ := strconv.ParseUint(articleIDParam, 10, 32)
	db := config.DB()

	var user entity.User
	if err := db.Preload("Likes").First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	var article entity.Article
	if err := db.First(&article, articleID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Article not found"})
		return
	}

	if err := db.Model(&user).Association("Likes").Delete(&article); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to unlike article"})
		return
	}
	db.Model(&article).UpdateColumn("like_count", gorm.Expr("like_count - ?", 1))
	services.ActivityLog(c, 13, 1, article.ID, &userID)
	c.JSON(http.StatusOK, gin.H{"message": "Article unliked"})
}

func AcceptPolicy(c *gin.Context) {
	claims := c.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID
	db := config.DB()
	var user entity.User

	fmt.Printf("error User not found %d", userID)
	// ค้นหาผู้ใช้จาก ID
	if err := db.First(&user, userID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
			fmt.Print("error User not found")
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// อัปเดตฟิลด์ AcceptPolicy เป็น true
	if err := db.Model(&user).Update("accept_policy", true).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update policy status"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Policy accepted successfully"})
}

// GET /user/likes
func GetLikedArticles(c *gin.Context) {
	claims := c.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID
	db := config.DB()

	var user entity.User
	if err := db.Preload("Likes").First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}
	c.JSON(http.StatusOK, user.Likes)
}
