package dailysubmission

import (
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"github.com/healthy/services/points"
	"github.com/healthy/utils/access"
	"github.com/healthy/utils/authctx"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const (
	statusPending  uint = 14
	statusApproved uint = 15
	statusRejected uint = 16
)

type createPayload struct {
	Type        string `json:"type"` // exercise | food
	ImageURL    string `json:"image_url"`
	Description string `json:"description"`
	DailylogID  uint   `json:"dailylog_id"`
}

type updatePayload struct {
	ImageURL    *string `json:"image_url"`
	Description *string `json:"description"`
}

func uintToPtr(i uint) *uint { return &i }

func validateContent(desc, imageURL string) string {
	if utf8.RuneCountInString(desc) > 1000 {
		return "description too long"
	}
	if len(imageURL) > 500 {
		return "image_url too long"
	}
	if imageURL != "" && !strings.HasPrefix(imageURL, "/uploads/") &&
		!strings.HasPrefix(imageURL, "http://") && !strings.HasPrefix(imageURL, "https://") {
		return "invalid image_url" // กัน javascript: และ scheme แปลกๆ
	}
	return ""
}

// loadAuthorized โหลดตาม :id แล้วตรวจว่าเป็นของผู้เรียกหรือ admin
func loadAuthorized(c *gin.Context, db *gorm.DB) (entity.Dailysubmission, bool) {
	var s entity.Dailysubmission
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return s, false
	}
	if err := db.First(&s, id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		}
		return s, false
	}
	var owner uint // 0 = ไม่มีเจ้าของ -> ผ่านเฉพาะ admin
	if s.UserID != nil {
		owner = *s.UserID
	}
	if !access.CanAccessUser(c, owner) {
		return s, false
	}
	return s, true
}

// GET /dailysubmissions (admin เท่านั้นที่ route)
func GetAll(c *gin.Context) {
	var submissions []entity.Dailysubmission
	if err := config.DB().Preload("User", access.AdminUser).Preload("Status").Preload("Dailylog").
		Find(&submissions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, submissions)
}

// GET /dailysubmissions/:id
func Get(c *gin.Context) {
	db := config.DB()
	s, ok := loadAuthorized(c, db)
	if !ok {
		return
	}
	db.Preload("User", access.PublicUser).Preload("Status").Preload("Dailylog").First(&s, s.ID)
	c.JSON(http.StatusOK, s)
}

// GET /dailysubmissions/user/:id
func GetByUserId(c *gin.Context) {
	uid, ok := access.RequireUserParam(c, "id")
	if !ok {
		return
	}
	var submissions []entity.Dailysubmission
	if err := config.DB().Preload("User", access.PublicUser).Preload("Status").Preload("Dailylog").
		Where("user_id = ?", uid).Find(&submissions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	if len(submissions) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "No submissions found"})
		return
	}
	c.JSON(http.StatusOK, submissions)
}

// POST /dailysubmissions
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
	p.Type = strings.TrimSpace(p.Type)
	if p.Type != "exercise" && p.Type != "food" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid type"})
		return
	}
	if msg := validateContent(p.Description, p.ImageURL); msg != "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": msg})
		return
	}

	db := config.DB()
	if p.DailylogID != 0 { // dailylog ต้องเป็นของผู้เรียก
		var n int64
		if err := db.Model(&entity.Dailylog{}).
			Where("id = ? AND user_id = ?", p.DailylogID, userID).Count(&n).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
			return
		}
		if n == 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid dailylog_id"})
			return
		}
	}

	// user_id จาก token, status เริ่มที่ pending เสมอ, reason/reviewed_at ผู้ใช้กำหนดเองไม่ได้
	submission := entity.Dailysubmission{
		UserID:      uintToPtr(userID),
		Type:        p.Type,
		ImageURL:    p.ImageURL,
		Description: p.Description,
		StatusID:    statusPending,
		DailylogID:  p.DailylogID,
	}
	if err := db.Create(&submission).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	services.ActivityLog(c, 1, 10, submission.ID, services.GetTokenUser(c))
	c.JSON(http.StatusCreated, gin.H{"message": "Daily submission created", "data": submission})
}

// PUT /dailysubmissions/:id  เจ้าของ/admin แก้ได้เฉพาะ description, image_url ตอนยังไม่ถูกตัดสิน
func Update(c *gin.Context) {
	var p updatePayload
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}
	db := config.DB()
	s, ok := loadAuthorized(c, db)
	if !ok {
		return
	}
	if s.StatusID == statusApproved || s.StatusID == statusRejected {
		c.JSON(http.StatusConflict, gin.H{"error": "already reviewed"})
		return
	}
	if p.Description != nil {
		s.Description = *p.Description
	}
	if p.ImageURL != nil {
		s.ImageURL = *p.ImageURL
	}
	if msg := validateContent(s.Description, s.ImageURL); msg != "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": msg})
		return
	}
	if err := db.Save(&s).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Daily submission updated", "data": s})
}

// DELETE /dailysubmissions/:id
func Delete(c *gin.Context) {
	db := config.DB()
	s, ok := loadAuthorized(c, db)
	if !ok {
		return
	}
	if err := db.Delete(&s).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	services.ActivityLog(c, 4, 10, s.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Deleted", "id": s.ID})
}

var errAlreadyReviewed = errors.New("already reviewed")

// review: ตัดสินใน transaction เดียว ล็อกแถว ตรวจสถานะ และให้แต้มตอน approve
// คืน (submission, แต้มที่ให้จริง, สำเร็จไหม) ตอบ error ให้เองเมื่อไม่สำเร็จ
func review(c *gin.Context, approve bool) (entity.Dailysubmission, uint, bool) {
	var sub entity.Dailysubmission
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return sub, 0, false
	}
	var req struct {
		Reason string `json:"reason" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Reason is required"})
		return sub, 0, false
	}
	req.Reason = strings.TrimSpace(req.Reason)
	if req.Reason == "" || utf8.RuneCountInString(req.Reason) > 500 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid reason"})
		return sub, 0, false
	}

	var awarded uint
	err := config.DB().Transaction(func(tx *gorm.DB) error {
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&sub, id).Error; err != nil {
			return err
		}
		if sub.StatusID == statusApproved || sub.StatusID == statusRejected {
			return errAlreadyReviewed
		}
		now := time.Now()
		sub.StatusID = statusRejected
		if approve {
			sub.StatusID = statusApproved
		}
		sub.Reason = req.Reason
		sub.ReviewedAt = &now
		if err := tx.Save(&sub).Error; err != nil {
			return err
		}
		if approve && sub.UserID != nil {
			given, err := points.AwardPoints(tx, *sub.UserID, points.SubmissionPoints,
				points.SourceSubmission, "sub"+strconv.FormatUint(uint64(sub.ID), 10))
			if err != nil {
				return err
			}
			if given {
				awarded = points.SubmissionPoints
			}
		}
		return nil
	})
	switch {
	case errors.Is(err, gorm.ErrRecordNotFound):
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
	case errors.Is(err, errAlreadyReviewed):
		c.JSON(http.StatusConflict, gin.H{"error": "already reviewed"})
	case err != nil:
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
	default:
		return sub, awarded, true
	}
	return sub, 0, false
}

// PATCH /dailysubmissions/:id/approve (admin เท่านั้นที่ route)
func Approve(c *gin.Context) {
	sub, awarded, ok := review(c, true)
	if !ok {
		return
	}
	services.ActivityLog(c, 6, 10, sub.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Submission approved", "data": sub, "points_awarded": awarded})
}

// PATCH /dailysubmissions/:id/reject (admin เท่านั้นที่ route)
func Reject(c *gin.Context) {
	sub, _, ok := review(c, false)
	if !ok {
		return
	}
	services.ActivityLog(c, 7, 10, sub.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Submission rejected", "data": sub})
}