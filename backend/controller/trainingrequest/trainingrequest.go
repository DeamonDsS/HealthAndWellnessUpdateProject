package trainingrequest

import (
	"errors"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"github.com/healthy/utils/access"
	"github.com/healthy/utils/authctx"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const (
	statusPending  uint = 11
	statusApproved uint = 12
	statusRejected uint = 13
)

type createPayload struct {
	Title       string `json:"title"`
	Description string `json:"description"`
}

type updatePayload struct {
	Title       *string `json:"title"`
	Description *string `json:"description"`
}

func validateText(title, desc string) string {
	title = strings.TrimSpace(title)
	if title == "" || utf8.RuneCountInString(title) > 200 {
		return "invalid title"
	}
	if utf8.RuneCountInString(desc) > 2000 {
		return "description too long"
	}
	return ""
}

func loadAuthorized(c *gin.Context, db *gorm.DB) (entity.TrainingRequest, bool) {
	var r entity.TrainingRequest
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return r, false
	}
	if err := db.First(&r, id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		}
		return r, false
	}
	if !access.CanAccessUser(c, r.UserID) {
		return r, false
	}
	return r, true
}

// GET /training-requests (admin เท่านั้นที่ route)
func GetAll(c *gin.Context) {
	var requests []entity.TrainingRequest
	if err := config.DB().Preload("User", access.AdminUser).Preload("Status").Find(&requests).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, requests)
}

// GET /training-requests/:id
func Get(c *gin.Context) {
	db := config.DB()
	r, ok := loadAuthorized(c, db)
	if !ok {
		return
	}
	db.Preload("User", access.PublicUser).Preload("Status").First(&r, r.ID)
	c.JSON(http.StatusOK, r)
}

// GET /training-requests/:id/user  (:id = user id)
func GetRequestByUserId(c *gin.Context) {
	uid, ok := access.RequireUserParam(c, "id")
	if !ok {
		return
	}
	var requests []entity.TrainingRequest
	if err := config.DB().Preload("User", access.PublicUser).Preload("Status").
		Where("user_id = ?", uid).Find(&requests).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	if len(requests) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "No requests found"})
		return
	}
	c.JSON(http.StatusOK, requests)
}

// POST /training-requests
func Create(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	var p createPayload
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}
	p.Title = strings.TrimSpace(p.Title)
	if msg := validateText(p.Title, p.Description); msg != "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": msg})
		return
	}
	request := entity.TrainingRequest{
		UserID:      userID, // จาก token
		Title:       p.Title,
		Description: p.Description,
		StatusID:    statusPending, // ผู้ใช้กำหนดเองไม่ได้
	}
	if err := config.DB().Create(&request).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	services.ActivityLog(c, 1, 9, request.ID, services.GetTokenUser(c))
	c.JSON(http.StatusCreated, gin.H{"message": "TrainingRequest created", "data": request})
}

// PUT /training-requests/:id  แก้ได้เฉพาะ title/description ตอนยังไม่ถูกตัดสิน
func Update(c *gin.Context) {
	var p updatePayload
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}
	db := config.DB()
	r, ok := loadAuthorized(c, db)
	if !ok {
		return
	}
	if r.StatusID == statusApproved || r.StatusID == statusRejected {
		c.JSON(http.StatusConflict, gin.H{"error": "already reviewed"})
		return
	}
	if p.Title != nil {
		r.Title = strings.TrimSpace(*p.Title)
	}
	if p.Description != nil {
		r.Description = *p.Description
	}
	if msg := validateText(r.Title, r.Description); msg != "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": msg})
		return
	}
	if err := db.Save(&r).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "TrainingRequest updated", "data": r})
}

// DELETE /training-requests/:id
func Delete(c *gin.Context) {
	db := config.DB()
	r, ok := loadAuthorized(c, db)
	if !ok {
		return
	}
	if err := db.Delete(&r).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	services.ActivityLog(c, 4, 9, r.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Deleted", "id": r.ID})
}

var errAlreadyReviewed = errors.New("already reviewed")

func review(c *gin.Context, approve bool) (entity.TrainingRequest, bool) {
	var r entity.TrainingRequest
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return r, false
	}
	err := config.DB().Transaction(func(tx *gorm.DB) error {
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&r, id).Error; err != nil {
			return err
		}
		if r.StatusID == statusApproved || r.StatusID == statusRejected {
			return errAlreadyReviewed
		}
		r.StatusID = statusRejected
		if approve {
			r.StatusID = statusApproved
		}
		return tx.Save(&r).Error
	})
	switch {
	case errors.Is(err, gorm.ErrRecordNotFound):
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
	case errors.Is(err, errAlreadyReviewed):
		c.JSON(http.StatusConflict, gin.H{"error": "already reviewed"})
	case err != nil:
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
	default:
		return r, true
	}
	return r, false
}

// PATCH /training-requests/:id/approve (admin เท่านั้นที่ route)
func Approve(c *gin.Context) {
	r, ok := review(c, true)
	if !ok {
		return
	}
	services.ActivityLog(c, 6, 9, r.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "TrainingRequest approved", "data": r})
}

// PATCH /training-requests/:id/reject (admin เท่านั้นที่ route)
func Reject(c *gin.Context) {
	r, ok := review(c, false)
	if !ok {
		return
	}
	services.ActivityLog(c, 7, 9, r.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "TrainingRequest rejected", "data": r})
}