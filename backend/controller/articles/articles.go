package articles

import (
	"fmt"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"gorm.io/gorm"
)

type CreateArticleInput struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	CoverURL    string `json:"cover_url"`
	Contents    string `json:"contents"`
	UserID      uint   `json:"user_id"`
	CategoryID  uint   `json:"category_id"`
	StatusID    uint   `json:"status_id"`
	Tags        []uint `json:"tags"`
}

func CreateArticle(c *gin.Context) {
	db := config.DB()

	var input CreateArticleInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Query Tag entities by IDs
	var tags []entity.Tag
	if len(input.Tags) > 0 {
		if err := db.Where("id IN ?", input.Tags).Find(&tags).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Tags not found"})
			return
		}
	}

	// Create Article object
	Article := entity.Article{
		Title:       input.Title,
		Description: input.Description,
		CoverURL:    input.CoverURL,
		Contents:    input.Contents,
		UserID:      input.UserID,
		CategoryID:  input.CategoryID,
		StatusID:    input.StatusID,
		Tags:        tags,
	}

	if err := db.Create(&Article).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	services.ActivityLog(c, 1, 1, Article.ID,&Article.UserID)

	stage := entity.ArticleStatusLog{
		TargetID:     Article.ID,
		UserID:       Article.UserID,
		FromStatusID: 1,
		ToStatusID:   Article.StatusID,
		Reason:       "",
	}
	db.Create(&stage)

	c.JSON(http.StatusOK, Article)
}

func UpdateArticle(c *gin.Context) {
	id := c.Param("id")
	Reason := c.Query("reject_reason")
	isCreate := c.DefaultQuery("saveLog", "true") == "true"

	action := c.Query("Action")
	db := config.DB()

	// ดึงค่า user จาก context
	user, exists := c.Get("token")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "กรุณาเข้าสู่ระบบ"})
		return
	}
	claims := user.(*services.JwtClaim)

	var article entity.Article
	var err error

	if claims.RoleID == 1 {
		err = db.Unscoped().Preload("Tags").First(&article, id).Error
	} else {
		err = db.Preload("Tags").First(&article, id).Error
	}

	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบบทความ"})
		return
	}

	// ตรวจสอบว่า user เป็นเจ้าของบทความ
	if article.UserID != claims.UserID && claims.RoleID != 1 {
		c.JSON(http.StatusForbidden, gin.H{"error": "คุณไม่มีสิทธิ์แก้ไขบทความนี้"})
		return
	}

	var input map[string]interface{}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// เตรียมเก็บสถานะเดิมไว้
	oldStatus := article.StatusID
	// อัปเดต Tags ถ้ามี
	if tagIDs, ok := input["tags"].([]interface{}); ok {
		var tags []entity.Tag
		var ids []uint
		for _, id := range tagIDs {
			if val, ok := id.(float64); ok {
				ids = append(ids, uint(val))
			}
		}
		if err := db.Where("id IN ?", ids).Find(&tags).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถโหลดแท็กได้"})
			return
		}
		if err := db.Model(&article).Association("Tags").Replace(&tags); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถอัปเดตแท็กได้"})
			return
		}
		delete(input, "tags")
	}

	// อัปเดตบทความ
	if err := db.Model(&article).Updates(input).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถอัปเดตบทความได้"})
		return
	}

	// Reload เพื่อให้ได้ค่าใหม่หลังอัปเดต
	db.First(&article, id)

	if isCreate {
		services.ActivityLog(c, 2, 1, article.ID,&article.UserID)
	}
	switch action {
	case "approve":
		services.ActivityLog(c, 6, 1, article.ID,&article.UserID)
		break
	case "reject":
		services.ActivityLog(c, 7, 1, article.ID,&article.UserID)
		break
	case "revision":

		services.ActivityLog(c, 8, 1, article.ID,&article.UserID)
		break
	default:
		// ไม่มี action พิเศษ	
	}

	// Log การเปลี่ยนสถานะ (ถ้ามี)
	if article.StatusID != oldStatus {
		// เปลี่ยนสถานะ → สร้าง log ใหม่
		stage := entity.ArticleStatusLog{
			TargetID:     article.ID,
			UserID:       article.UserID,
			FromStatusID: oldStatus,
			ToStatusID:   article.StatusID,
			Reason:       Reason,
		}
		if err := db.Create(&stage).Error; err != nil {
			fmt.Println("บันทึก status log ไม่สำเร็จ:", err)
		}
	}

	c.JSON(http.StatusOK, article)
}




// อันนี้บ่ใช้แล้ว search แทน บ่ลบสื่อๆ
func GetArticleByUserID(c *gin.Context) {
	userID := c.Param("user_id")
	var articles []entity.Article

	db := config.DB()

	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user_id is required"})
		return
	}

	var pagination entity.Pagination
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

	var totalCount int64
	if err := db.Model(&entity.Article{}).Where("user_id = ?", userID).Count(&totalCount).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถนับจำนวนบทความได้"})
		return
	}

	query := db.
		Preload("Favorites").
		Preload("User").
		Where("articles.user_id = ?", userID).
		Limit(pagination.PageSize).
		Offset(offset)

	if err := query.Find(&articles).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusOK, gin.H{
				"data":        []entity.Article{},
				"page":        pagination.Page,
				"page_size":   pagination.PageSize,
				"total_count": totalCount,
				"total_pages": (totalCount + int64(pagination.PageSize) - 1) / int64(pagination.PageSize),
			})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถดึงบทความได้", "details": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data":        articles,
		"page":        pagination.Page,
		"page_size":   pagination.PageSize,
		"total_count": totalCount,
		"total_pages": (totalCount + int64(pagination.PageSize) - 1) / int64(pagination.PageSize),
	})

}

func GetArticleByIDForUpdate(c *gin.Context) {
	id := c.Param("id")
	var article entity.Article
	db := config.DB()

	if err := db.
		Preload("User").
		Preload("Category").
		Preload("Status").
		Preload("Tags").
		Preload("Files").
		First(&article, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบบทความ"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "เกิดข้อผิดพลาด"})
		}
		return
	}

	c.JSON(http.StatusOK, article)
}
func GetArticleByID(c *gin.Context) {
	id := c.Param("id")
	clientIP := c.ClientIP()
	feeds := c.Query("feeds")=="true"
	db := config.DB()
	var userID *uint
	if token, exists := c.Get("token"); exists {
		claims := token.(*services.JwtClaim)
		userID = &claims.UserID
	}
	var article entity.Article

	if err := db.First(&article, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบบทความ"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "เกิดข้อผิดพลาด"})
		}
		return
	}

	fmt.Println("on feeds =", feeds);
	if feeds {

	// ตรวจสอบว่า IP นี้เคยดูบทความนี้ใน 10 นาทีที่ผ่านมาหรือยัง จาก ActivityLog
	var recentActivity entity.ActivityLog
	tenMinutesAgo := time.Now().Add(-10 * time.Minute)

	err := db.Where("action_id = ? AND target_type_id = ? AND target_id = ? AND ip_address = ? AND created_at > ?",
		10, 1, article.ID, clientIP, tenMinutesAgo).
		First(&recentActivity).Error
	
	
	if err == gorm.ErrRecordNotFound {
		log.Printf("IP %s ยังไม่เคยดูบทความ %d ในช่วง 10 นาทีที่ผ่านมา", clientIP, article.ID)
		// อัปเดตยอดวิว
		db.Model(&article).Update("views_count", article.ViewsCount+1)
		services.ActivityLog(c, 10, 1, article.ID,userID) 
		if userID != nil {
			log.Printf("userID- -- %d", *userID)
		} else {
			log.Println("userID- -- anonymous")
		}
	}
}

	sendArticleByID(c, id)
}

func sendArticleByID(c *gin.Context, id string) {
	var article entity.Article
	db := config.DB()

	if err := db.
		Preload("User").
		Preload("Category").
		Preload("Status").
		Preload("Tags").
		Preload("Files").
		First(&article, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบบทความ"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "เกิดข้อผิดพลาด"})
		}
		return
	}

	var responseData entity.ArticleResponse
	r := entity.ArticleResponse{
		ID:          article.ID,
		CreatedAt:   article.CreatedAt,
		UpdatedAt:   article.UpdatedAt,
		ViewsCount:  article.ViewsCount,
		LikeCount:   article.LikeCount,
		ShareCount:  article.ShareCount,
		UserID:      article.UserID,
		Title:       article.Title,
		Description: article.Description,
		Contents:    article.Contents,
		CoverURL:    article.CoverURL,
		CategoryID:  article.CategoryID,
		StatusID:    article.StatusID,
		Category: struct {
			Name string `json:"category_name"`
		}{
			Name: article.Category.Name,
		},
	}

	if article.DeletedAt.Valid {
		r.DeletedAt = &article.DeletedAt.Time
	}

	r.User.UserName = article.User.UserName
	r.User.AvatarURL = article.User.AvatarURL

	for _, tag := range article.Tags {
		r.Tags = append(r.Tags, struct {
			ID   uint   `json:"ID"`
			Name string `json:"name"`
		}{
			ID:   tag.ID,
			Name: tag.Name,
		})
	}

	for _, comment := range article.Comments {
		r.Comments = append(r.Comments, struct {
			ID uint `json:"ID"`
		}{
			ID: comment.ID,
		})
	}

	for _, file := range article.Files {
		r.Files = append(r.Files, struct {
			ID      uint   `json:"ID"`
			FileURL string `json:"file_url"`
		}{
			ID:      file.ID,
			FileURL: file.FileURL,
		})
	}

	responseData = r

	c.JSON(http.StatusOK, responseData)
}

func ManageArticle(c *gin.Context) {
	id := c.Param("id")
	actionType := c.Query("actionType") // archive / delete / restore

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

	// ใช้ Unscoped เพื่อค้นหาบทความทั้งที่ลบและไม่ลบ
	var article entity.Article
	if err := db.Unscoped().
		Preload("Tags").
		Preload("Comments").
		Preload("Files").
		Preload("User").
		First(&article, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบบทความ"})
		return
	}

	isOwner := article.UserID == claims.UserID
	isAdmin := currentUser.RoleID == 1

	if !isOwner && !isAdmin {
		c.JSON(http.StatusForbidden, gin.H{"error": "คุณไม่มีสิทธิ์ทำรายการนี้"})
		return
	}

	oldStatus := article.StatusID
	var newStatus uint
	var actionID int
	var msg string
	var err error

	switch actionType {
	case "restore":
		// กู้คืนจาก archive (soft delete เดิม)
		if article.DeletedAt.Time.IsZero() {
			c.JSON(http.StatusBadRequest, gin.H{"error": "บทความนี้ไม่ได้ถูกเก็บเข้าคลัง"})
			return
		}
		// เคลียร์ deleted_at ให้กลับมาใช้งานได้

		fmt.Printf("Before restore: article = %+v\n", article)

		// เคลียร์ deleted_at ใน DB
		if err := db.Model(&article).Unscoped().Update("deleted_at", nil).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถกู้คืนบทความได้"})
			return
		}

		// Reload ข้อมูลล่าสุดจาก DB
		if err := db.Unscoped().
			Preload("Tags").
			Preload("Comments").
			Preload("Files").
			Preload("User").
			First(&article, article.ID).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถโหลดข้อมูลบทความหลัง restore ได้"})
			return
		}

		fmt.Printf("After restore & reload: article = %+v\n", article)

		newStatus = 1 // กลับไปสถานะปกติ
		actionID = 5  // restore
		msg = "กู้คืนบทความเรียบร้อยแล้ว"

		services.ActivityLog(c, uint(actionID), 1, article.ID,&article.UserID)

	case "hard", "delete":
		// ลบถาวร (เฉพาะแอดมิน)
		if !isAdmin {
			c.JSON(http.StatusForbidden, gin.H{"error": "เฉพาะผู้ดูแลระบบเท่านั้นที่สามารถลบถาวรได้"})
			return
		}

		// ใช้ Transaction เพื่อลบความสัมพันธ์และข้อมูลลูกก่อน แล้วค่อยลบตัวบทความ
		err = db.Transaction(func(tx *gorm.DB) error {
			// ลบ comments แบบ hierarchical: ลบ replies ก่อน แล้วค่อยลบ parent
			if err := tx.Unscoped().Where("article_id = ? AND parent_id IS NOT NULL", article.ID).Delete(&entity.Comment{}).Error; err != nil {
				return err
			}
			if err := tx.Unscoped().Where("article_id = ? AND parent_id IS NULL", article.ID).Delete(&entity.Comment{}).Error; err != nil {
				return err
			}

			// ลบไฟล์แนบ
			if err := tx.Unscoped().Where("article_id = ?", article.ID).Delete(&entity.ArticleFile{}).Error; err != nil {
				return err
			}

			// เคลียร์ความสัมพันธ์ many2many
			if err := tx.Model(&article).Association("Tags").Clear(); err != nil {
				return err
			}
			if err := tx.Model(&article).Association("Favorites").Clear(); err != nil {
				return err
			}
			if err := tx.Model(&article).Association("Likes").Clear(); err != nil {
				return err
			}

			// ลบตัวบทความแบบถาวร
			return tx.Unscoped().Delete(&article).Error
		})

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถลบบทความได้: " + err.Error()})
			return
		}

		// ตั้งค่าการ log
		newStatus = 6
		actionID = 4
		msg = "ลบบทความถาวรเรียบร้อยแล้ว"

		services.ActivityLog(c, uint(actionID), 1, article.ID,&article.UserID)

		// บันทึก StatusLog
		if oldStatus != newStatus {
			statusLog := entity.ArticleStatusLog{
				TargetID:     article.ID,
				UserID:       article.UserID,
				FromStatusID: oldStatus,
				ToStatusID:   newStatus,
				Reason:       "",
			}
			if err := db.Create(&statusLog).Error; err != nil {
				fmt.Println("บันทึก status log ไม่สำเร็จ:", err)
			}
		}

		c.JSON(http.StatusOK, gin.H{"message": msg})
		return

	case "", "archive":
		// Archive (แทน soft delete เดิม)
		if !article.DeletedAt.Time.IsZero() {
			c.JSON(http.StatusBadRequest, gin.H{"error": "บทความนี้ถูกเก็บเข้าคลังแล้ว"})
			return
		}

		// สำหรับ archive: เคลียร์ many2many relationships ที่จำเป็น (ตามพฤติกรรม soft เดิม)
		if err := db.Model(&article).Association("Tags").Clear(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ลบแท็กไม่สำเร็จ"})
			return
		}

		// ใช้ soft delete ของ GORM เพื่อย้ายเข้าคลัง
		err = db.Delete(&article).Error
		newStatus = 5 // archive (ใช้ค่าเดิมของ soft delete)
		actionID = 3  // action archive (soft เดิม)
		msg = "เก็บบทความเข้าคลังเรียบร้อยแล้ว (archive)"

	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "actionType ไม่ถูกต้อง (รองรับ: achrive, hard, restore)"})
		return
	}

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถทำรายการได้: " + err.Error()})
		return
	}

	// สำหรับ archive / restore → log หลังทำ

	services.ActivityLog(c, uint(actionID), 1, article.ID,&article.UserID)

	if oldStatus != newStatus {
		statusLog := entity.ArticleStatusLog{
			TargetID:     article.ID,
			UserID:       article.UserID,
			FromStatusID: oldStatus,
			ToStatusID:   newStatus,
			Reason:       "",
		}
		if err := db.Create(&statusLog).Error; err != nil {
			fmt.Println("บันทึก status log ไม่สำเร็จ:", err)
		}
	}

	c.JSON(http.StatusOK, gin.H{"message": msg})
}

func GetArticleStatusLogs(c *gin.Context) {
	articleID := c.Param("id")
	var logs []entity.ArticleStatusLog

	if err := config.DB().
		Where("target_id = ?", articleID).
		Order("created_at asc").
		Preload("FromStatus").
		Preload("ToStatus").
		Find(&logs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "โหลดประวัติไม่สำเร็จ"})
		return
	}

	c.JSON(http.StatusOK, logs)
}

func GetRelatedArticles(c *gin.Context) {
	relatedID := c.Query("related_to")
	var pagination entity.Pagination
	if err := c.ShouldBindQuery(&pagination); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid pagination parameters"})
		return
	}
	if pagination.Page <= 0 {
		pagination.Page = 1
	}
	if pagination.PageSize <= 0 {
		pagination.PageSize = 8
	}
	offset := (pagination.Page - 1) * pagination.PageSize

	db := config.DB()
	var relatedArticle entity.Article
	if err := db.Preload("Tags").First(&relatedArticle, relatedID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบบทความต้นทาง"})
		return
	}

	// สร้าง query สำหรับบทความที่เกี่ยวข้อง
	query := db.Model(&entity.Article{}).Where("id != ?", relatedArticle.ID).Where("status_id = ?", 3).Distinct()

	// เงื่อนไขความเกี่ยวข้อง
	tagIDs := make([]uint, 0)
	for _, tag := range relatedArticle.Tags {
		tagIDs = append(tagIDs, tag.ID)
	}
	if len(tagIDs) > 0 {
		query = query.Joins("JOIN article_tags ON article_tags.article_id = articles.id").
			Where("article_tags.tag_id IN ?", tagIDs).
			Where("status_id = ?", 3)
	}
	query = query.Or("category_id = ? AND status_id = ?", relatedArticle.CategoryID, 3).
		Or("user_id = ? AND status_id = ?", relatedArticle.UserID, 3)

	var totalCount int64
	if err := query.Count(&totalCount).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถนับจำนวนบทความได้"})
		return
	}

	// ดึงบทความที่เกี่ยวข้อง
	var relatedArticles []entity.Article
	if err := query.Preload("User").Preload("Tags").Preload("Comments").
		Order("updated_at DESC").
		Limit(pagination.PageSize).Offset(offset).
		Find(&relatedArticles).Error; err != nil || len(relatedArticles) == 0 {
		// fallback: ดึงบทความยอดวิวสูงสุด
		db.Model(&entity.Article{}).
			Preload("User").Preload("Tags").Preload("Comments").
			Order("views_count DESC").
			Limit(pagination.PageSize).Offset(offset).
			Find(&relatedArticles)
	}

	// Mapping response
	var responseData []entity.ArticleResponse
	for _, a := range relatedArticles {
		var r entity.ArticleResponse
		r.ID = a.ID
		r.CreatedAt = a.CreatedAt
		r.UpdatedAt = a.UpdatedAt
		if a.DeletedAt.Valid {
			r.DeletedAt = &a.DeletedAt.Time
		}
		r.ViewsCount = a.ViewsCount
		r.LikeCount = a.LikeCount
		r.ShareCount = a.ShareCount
		r.UserID = a.UserID
		r.User.UserName = a.User.UserName
		r.User.AvatarURL = a.User.AvatarURL
		r.Title = a.Title
		r.Description = a.Description
		r.CoverURL = a.CoverURL
		r.CategoryID = a.CategoryID
		r.StatusID = a.StatusID

		for _, tag := range a.Tags {
			r.Tags = append(r.Tags, struct {
				ID   uint   `json:"ID"`
				Name string `json:"name"`
			}{ID: tag.ID, Name: tag.Name})
		}
		for _, comment := range a.Comments {
			r.Comments = append(r.Comments, struct {
				ID uint `json:"ID"`
			}{ID: comment.ID})
		}
		for _, file := range a.Files {
			r.Files = append(r.Files, struct {
				ID      uint   `json:"ID"`
				FileURL string `json:"file_url"`
			}{ID: file.ID, FileURL: file.FileURL})
		}
		responseData = append(responseData, r)
	}

	c.JSON(http.StatusOK, gin.H{
		"data":        responseData,
		"page":        pagination.Page,
		"page_size":   pagination.PageSize,
		"total_count": len(responseData),
		"total_pages": (totalCount + int64(pagination.PageSize) - 1) / int64(pagination.PageSize),
	})
}

func GetTopViewArticles(c *gin.Context) {
	var pagination entity.Pagination
	if err := c.ShouldBindQuery(&pagination); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid pagination parameters"})
		return
	}
	if pagination.Page <= 0 {
		pagination.Page = 1
	}
	if pagination.PageSize <= 0 {
		pagination.PageSize = 8
	}
	offset := (pagination.Page - 1) * pagination.PageSize

	db := config.DB()

	// ดึงเฉพาะบทความที่ status_id = 3 และเรียงตาม views_count
	query := db.Model(&entity.Article{}).
		Where("status_id = ?", 3).
		Order("views_count DESC")

	var totalCount int64
	if err := query.Count(&totalCount).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถนับจำนวนบทความได้"})
		return
	}

	var articles []entity.Article
	if err := query.
		Preload("User").
		Preload("Tags").
		Preload("Comments").
		Preload("Files").
		Limit(pagination.PageSize).
		Offset(offset).
		Find(&articles).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถดึงบทความได้"})
		return
	}

	// Mapping response
	var responseData []entity.ArticleResponse
	for _, a := range articles {
		var r entity.ArticleResponse
		r.ID = a.ID
		r.CreatedAt = a.CreatedAt
		r.UpdatedAt = a.UpdatedAt
		if a.DeletedAt.Valid {
			r.DeletedAt = &a.DeletedAt.Time
		}
		r.ViewsCount = a.ViewsCount
		r.LikeCount = a.LikeCount
		r.ShareCount = a.ShareCount
		r.UserID = a.UserID
		r.User.UserName = a.User.UserName
		r.User.AvatarURL = a.User.AvatarURL
		r.Title = a.Title
		r.Description = a.Description
		r.CoverURL = a.CoverURL
		r.CategoryID = a.CategoryID
		r.StatusID = a.StatusID

		for _, tag := range a.Tags {
			r.Tags = append(r.Tags, struct {
				ID   uint   `json:"ID"`
				Name string `json:"name"`
			}{ID: tag.ID, Name: tag.Name})
		}
		for _, comment := range a.Comments {
			r.Comments = append(r.Comments, struct {
				ID uint `json:"ID"`
			}{ID: comment.ID})
		}
		for _, file := range a.Files {
			r.Files = append(r.Files, struct {
				ID      uint   `json:"ID"`
				FileURL string `json:"file_url"`
			}{ID: file.ID, FileURL: file.FileURL})
		}

		responseData = append(responseData, r)
	}

	c.JSON(http.StatusOK, gin.H{
		"data":        responseData,
		"page":        pagination.Page,
		"page_size":   pagination.PageSize,
		"total_count": totalCount,
		"total_pages": (totalCount + int64(pagination.PageSize) - 1) / int64(pagination.PageSize),
	})
}
