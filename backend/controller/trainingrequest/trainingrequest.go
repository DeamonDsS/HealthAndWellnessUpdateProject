package trainingrequest

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
)

// Payload ที่ใช้รับข้อมูลจาก client
type TrainingRequestPayload struct {
	UserID      uint   `json:"user_id"`
	Title       string `json:"title"`
	Description string `json:"description"`
	StatusID    uint   `json:"status_id"`
}

// GET /training-requests
func GetAll(c *gin.Context) {
	var requests []entity.TrainingRequest
	db := config.DB()

	// preload user และ status ด้วย
	if result := db.Preload("User").Preload("Status").Find(&requests); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, requests)
}

// GET /training-requests/:id
func Get(c *gin.Context) {
	id := c.Param("id")
	var request entity.TrainingRequest
	db := config.DB()

	if err := db.Preload("User").Preload("Status").First(&request, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	c.JSON(http.StatusOK, request)
}

func GetRequestByUserId(c *gin.Context) {
    id := c.Param("id")
    var Requests []entity.TrainingRequest // <-- slice, not struct
    db := config.DB()

    if result := db.Preload("User").Preload("Status").Where("user_id = ?", id).Find(&Requests); result.Error != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
        return
    }

    if len(Requests) == 0 {
        c.JSON(http.StatusNotFound, gin.H{"error": "No sessions found"})
        return
    }

    c.JSON(http.StatusOK, Requests) // return array
}

// POST /training-requests
func Create(c *gin.Context) {
	var payload TrainingRequestPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	request := entity.TrainingRequest{
		UserID:      payload.UserID,
		Title:       payload.Title,
		Description: payload.Description,
		StatusID:    payload.StatusID,
	}

	db := config.DB()
	if err := db.Create(&request).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	
	services.ActivityLog(c, 1, 9, request.ID, services.GetTokenUser(c))

	c.JSON(http.StatusCreated, gin.H{"message": "TrainingRequest created", "data": request})
}

// PUT /training-requests/:id
func Update(c *gin.Context) {
	id := c.Param("id")
	var payload TrainingRequestPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	var request entity.TrainingRequest
	db := config.DB()
	if err := db.First(&request, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	request.UserID = payload.UserID
	request.Title = payload.Title
	request.Description = payload.Description
	request.StatusID = payload.StatusID

	if err := db.Save(&request).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "TrainingRequest updated", "data": request})
}

// DELETE /training-requests/:id
func Delete(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var request entity.TrainingRequest
	if err := db.First(&request, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	if err := db.Delete(&request).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	services.ActivityLog(c, 4, 9, request.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Deleted", "id": request.ID})
}

// PATCH /training-requests/:id/approve
func Approve(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var request entity.TrainingRequest
	if err := db.First(&request, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	// สมมติ StatusID = 2 คือ Approved
	request.StatusID = 12

	if err := db.Save(&request).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	services.ActivityLog(c, 6, 9, request.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "TrainingRequest approved", "data": request})
}

// PATCH /training-requests/:id/reject
func Reject(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var request entity.TrainingRequest
	if err := db.First(&request, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	// สมมติ StatusID = 3 คือ Rejected
	request.StatusID = 13

	if err := db.Save(&request).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	services.ActivityLog(c, 7, 9, request.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "TrainingRequest rejected", "data": request})
}
