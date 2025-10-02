package comments

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"gorm.io/gorm"
)

// POST /categories
func CreateComments(c *gin.Context) {
	var comments entity.Comment
	db := config.DB()
	if err := c.ShouldBindJSON(&comments); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := db.Create(&comments).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	services.ActivityLog(c, 1, 6, comments.ID,services.GetTokenUser(c))
	c.JSON(http.StatusOK, comments)
}


func GetCommentByArticleID(c *gin.Context) {
	articleID := c.Param("id")

	var comments []entity.Comment
	db := config.DB()

	if err := db.Where("article_id = ?", articleID).
		Preload("User").
		Preload("Replies.User").
		Order("created_at DESC").
		Find(&comments).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "ไม่สามารถดึงความคิดเห็นได้",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data":  comments,
		"count": len(comments),
	})
}

type Pagination struct {
	Page     int `form:"page,default=1"`
	PageSize int `form:"page_size,default=20"`
}

func GetAllComment(c *gin.Context) {
	db := config.DB()

	var pagination Pagination
	if err := c.ShouldBindQuery(&pagination); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid pagination parameters"})
		return
	}
	if pagination.Page <= 0 {
		pagination.Page = 1
	}
	if pagination.PageSize <= 0 {
		pagination.PageSize = 20
	}
	offset := (pagination.Page - 1) * pagination.PageSize

	search := strings.TrimSpace(c.Query("search"))
	filter := c.Query("status")

	query := db.Model(&entity.Comment{})

	// นับจำนวนทั้งหมด
	var totalCount int64
	if err := query.Count(&totalCount).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถนับจำนวนคอมเมนต์ได้"})
		return
	}
	var comments interface{}
	type CommentResp struct {
		CommentID   uint       `json:"comment_id"`
		ParentID    uint       `json:"parent_id"`
		CreatedAt   time.Time  `json:"created_at"`
		DeletedAt   *time.Time `json:"deleted_at"`
		Content     string     `json:"content"`
		ArticleID   string     `json:"article_id"`
		OwnerName   string     `json:"owner_name"`
		OwnerAvatar string     `json:"owner_avatar"`
	}
	query = db.Table("comments").
		Select(`
			comments.id AS comment_id,
			comments.created_at AS created_at,
			comments.deleted_at AS deleted_at,
			comments.content,
			comments.parent_id,
			owner.user_name AS owner_name,
			owner.avatar_url AS owner_avatar,
			articles.id as article_id
		`).
		Joins("JOIN users AS owner ON owner.id = comments.user_id").
		Joins("JOIN articles  ON articles.id = comments.article_id")

		// กำหนด filter
	if filter == "archive" {
		query = query.Unscoped().Where("comments.deleted_at IS NOT NULL")
	} else {
		query = query.Where("comments.deleted_at IS NULL")
	}

	if search != "" {
		query = query.Where("content LIKE ? owner_name LIKE ?", "%"+search+"%", "%"+search+"%")
	}

	var data []CommentResp
	query.Count(&totalCount)
	if err := query.
		Order("comments.created_at DESC").
		Offset(offset).
		Limit(pagination.PageSize).
		Scan(&data).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	comments = data

	// ✅ ตอบกลับ
	c.JSON(http.StatusOK, gin.H{
		"data":        comments,
		"page":        pagination.Page,
		"page_size":   pagination.PageSize,
		"total_count": totalCount,
		"total_pages": (totalCount + int64(pagination.PageSize) - 1) / int64(pagination.PageSize),
	})
}

func ManageComment(c *gin.Context) {
	id := c.Param("id")
	actionType := c.Query("actionType") // archive / hard / restore

	db := config.DB()

	// ตรวจสอบ token
	user, exists := c.Get("token")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "กรุณาเข้าสู่ระบบ"})
		return
	}
	claims, ok := user.(*services.JwtClaim)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "โทเคนไม่ถูกต้อง"})
		return
	}

	// ดึงข้อมูลผู้ใช้
	var currentUser entity.User
	if err := db.First(&currentUser, claims.UserID).Error; err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "ไม่สามารถดึงข้อมูลผู้ใช้ได้"})
		return
	}

	// ดึง comment (รวม soft deleted ด้วย)
	var comment entity.Comment
	if err := db.Unscoped().First(&comment, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบความคิดเห็น"})
		return
	}

	isOwner := comment.UserID == claims.UserID
	isAdmin := currentUser.RoleID == 1

	if !isOwner && !isAdmin {
		c.JSON(http.StatusForbidden, gin.H{"error": "คุณไม่มีสิทธิ์ทำรายการนี้"})
		return
	}

	var err error
	var msg string
	actionId := 0

	switch actionType {
	case "restore":
		actionId = 5
		if comment.DeletedAt.Time.IsZero() {
			c.JSON(http.StatusBadRequest, gin.H{"error": "ความคิดเห็นนี้ไม่ได้ถูกลบ"})
			return
		}
		err = db.Model(&comment).Unscoped().Update("deleted_at", nil).Error
		msg = "กู้คืนความคิดเห็นเรียบร้อยแล้ว"

	case "hard", "delete":
		actionId = 4
		if !isAdmin {
			c.JSON(http.StatusForbidden, gin.H{"error": "เฉพาะผู้ดูแลระบบเท่านั้นที่สามารถลบถาวรได้"})
			return
		}

		// ลบ replies ก่อน แล้วลบ comment หลัก
		err = db.Transaction(func(tx *gorm.DB) error {
			if err := tx.Unscoped().Where("parent_id = ?", comment.ID).Delete(&entity.Comment{}).Error; err != nil {
				return err
			}
			return tx.Unscoped().Delete(&comment).Error
		})
		msg = "ลบความคิดเห็นถาวรเรียบร้อยแล้ว"

	case "", "archive":
		actionId = 3
		if !comment.DeletedAt.Time.IsZero() {
			c.JSON(http.StatusBadRequest, gin.H{"error": "ความคิดเห็นนี้ถูกเก็บเข้าคลังแล้ว"})
			return
		}

		// Soft delete ตัวลูกก่อน แล้วค่อยลบตัวหลัก
		err = db.Transaction(func(tx *gorm.DB) error {
			if err := tx.Where("parent_id = ?", comment.ID).Delete(&entity.Comment{}).Error; err != nil {
				return err
			}
			return tx.Delete(&comment).Error
		})
		msg = "เก็บความคิดเห็นเข้าคลังเรียบร้อยแล้ว (soft delete)"

	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "actionType ไม่ถูกต้อง (รองรับ: archive, hard, restore)"})
		return
	}

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถทำรายการได้: " + err.Error()})
		return
	}
	idUint64, err := strconv.ParseUint(id, 10, 64)
	iduint := uint(idUint64)

	services.ActivityLog(c, uint(actionId), 6, iduint,services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": msg})
}
