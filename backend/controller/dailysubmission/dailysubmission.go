package dailysubmission

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
)

// Payload สำหรับรับ JSON จาก client
type DailysubmissionPayload struct {
	UserID      uint   `json:"user_id"`
	Type        string `json:"type"`        // exercise | food
	ImageURL    string `json:"image_url"`
	Description string `json:"description"`
	Reason		string `json:"reason"`
	StatusID    uint   `json:"status_id"`
	DailylogID  uint   `json:"dailylog_id"`
	ReviewedAt  *time.Time `json:"reviewed_at"`
}

func uintToPtr(i uint) *uint {
	return &i
}
// ------------------------ GET ------------------------

// GET /daily-submissions
func GetAll(c *gin.Context) {
	var submissions []entity.Dailysubmission
	db := config.DB()

	if result := db.Preload("User").Preload("Status").Preload("Dailylog").Find(&submissions); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, submissions)
}

// GET /daily-submissions/:id
func Get(c *gin.Context) {
	id := c.Param("id")
	var submission entity.Dailysubmission
	db := config.DB()

	if err := db.Preload("User").Preload("Status").Preload("Dailylog").First(&submission, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	c.JSON(http.StatusOK, submission)
}

// GET /daily-submissions/user/:id
func GetByUserId(c *gin.Context) {
	id := c.Param("id")
	var submissions []entity.Dailysubmission
	db := config.DB()

	if result := db.Preload("User").Preload("Status").Preload("Dailylog").Where("user_id = ?", id).Find(&submissions); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	if len(submissions) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "No submissions found"})
		return
	}

	c.JSON(http.StatusOK, submissions)
	
}

// ------------------------ POST ------------------------

// POST /daily-submissions
func Create(c *gin.Context) {
	var payload DailysubmissionPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	submission := entity.Dailysubmission{
		UserID:      uintToPtr(payload.UserID),
		Type:        payload.Type,
		ImageURL:    payload.ImageURL,
		Description: payload.Description,
		Reason: 	 payload.Reason,
		StatusID:    payload.StatusID,
		DailylogID:  payload.DailylogID,
		ReviewedAt:  payload.ReviewedAt,
	}

	db := config.DB()
	if err := db.Create(&submission).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	services.ActivityLog(c, 1, 10, submission.ID, services.GetTokenUser(c))
	c.JSON(http.StatusCreated, gin.H{"message": "Daily submission created", "data": submission})
}

// ------------------------ PUT ------------------------

// PUT /daily-submissions/:id
func Update(c *gin.Context) {
	id := c.Param("id")
	var payload DailysubmissionPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	var submission entity.Dailysubmission
	db := config.DB()
	if err := db.First(&submission, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	submission.UserID = uintToPtr(payload.UserID)
	submission.Type = payload.Type
	submission.ImageURL = payload.ImageURL
	submission.Description = payload.Description
	submission.Reason = payload.Reason
	submission.StatusID = payload.StatusID
	submission.DailylogID = payload.DailylogID
	submission.ReviewedAt = payload.ReviewedAt

	if err := db.Save(&submission).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Daily submission updated", "data": submission})
}

// ------------------------ DELETE ------------------------

// DELETE /daily-submissions/:id
func Delete(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var submission entity.Dailysubmission
	if err := db.First(&submission, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	if err := db.Delete(&submission).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	services.ActivityLog(c, 4, 10, submission.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Deleted", "id": submission.ID})
}

// ------------------------ PATCH ------------------------

// PATCH /daily-submissions/:id/approve
func Approve(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var submission entity.Dailysubmission
	if err := db.First(&submission, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	// Get reason from request body
	var req struct {
		Reason string `json:"reason" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Reason is required"})
		return
	}

	// Update submission with reason and reviewed_at
	now := time.Now()
	submission.StatusID = 15 // Approved
	submission.Reason = req.Reason
	submission.ReviewedAt = &now // Make sure this field exists in your entity

	if err := db.Save(&submission).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	services.ActivityLog(c, 6, 10, submission.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Submission approved", "data": submission})
}

// PATCH /daily-submissions/:id/reject
func Reject(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var submission entity.Dailysubmission
	if err := db.First(&submission, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	// Get reason from request body
	var req struct {
		Reason string `json:"reason" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Reason is required"})
		return
	}

	// Update submission with reason and reviewed_at
	now := time.Now()
	submission.StatusID = 16 // Rejected
	submission.Reason = req.Reason
	submission.ReviewedAt = &now // Make sure this field exists in your entity

	if err := db.Save(&submission).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	services.ActivityLog(c, 7, 10, submission.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Submission rejected", "data": submission})
}
