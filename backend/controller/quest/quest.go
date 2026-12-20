package quest

import (
	"net/http"

    "github.com/healthy/utils/access"
    "github.com/healthy/utils/authctx"
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
)

type QuestPayload struct {
    Title       string `json:"title" binding:"required"`
    Description string `json:"description"`
    VideoURL    string `json:"video_url" binding:"required,url"`
    Duration    uint   `json:"duration"`
    Points      uint   `json:"quest_points"`
    DayOfWeek   *uint8  `json:"day_of_week" binding:"min=0,max=6"`
    Thumbnail   string `json:"thumbnail"`
    IsActive    *bool  `json:"is_active"`
    UserID      uint   `json:"user_id" binding:"required"`
}

type UpdateQuestPayload struct {
    Title       string `json:"title"`
    Description string `json:"description"`
    VideoURL    string `json:"video_url"` // ไม่มี binding:"required"
    Duration    uint   `json:"duration"`
    Points      uint   `json:"quest_points"`
    DayOfWeek   *uint8  `json:"day_of_week" binding:"min=0,max=6"`
    Thumbnail   string `json:"thumbnail"`
    IsActive    *bool  `json:"is_active"`
    // ไม่ต้องมี UserID เพราะเราไม่ควรเปลี่ยนคนสร้าง Quest ตอนอัปเดต
}


func GetAll(c *gin.Context) {
	var quest []entity.Quest
	db := config.DB()

	if result := db.Preload("User", access.PublicUser).Find(&quest); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, quest)
}

func Get(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var quest entity.Quest
	db := config.DB()

	if result := db.Preload("User", access.PublicUser).First(&quest, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, quest)
}

func Create(c *gin.Context) {
	var payload QuestPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	quest := entity.Quest{
		Title: payload.Title,
    	Description: payload.Description,
    	VideoURL: payload.VideoURL,
    	Duration: payload.Duration,  
    	Points: payload.Points,
    	Thumbnail: payload.Thumbnail,
		UserID: payload.UserID,
	}

	if payload.IsActive != nil {
    quest.IsActive = *payload.IsActive
	}

	if payload.DayOfWeek != nil {
    quest.DayOfWeek = *payload.DayOfWeek
}

	db := config.DB()
	if err := db.Create(&quest).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
     services.ActivityLog(c, 1, 12, quest.ID, services.GetTokenUser(c))
	c.JSON(http.StatusCreated, gin.H{"message": "Quest Create success", "data": quest})
}


func Update(c *gin.Context) {
    id := c.Param("id")
    var payload UpdateQuestPayload // <--- เปลี่ยนมาใช้ struct ใหม่

    // ตอนนี้ Binding จะไม่ล้มเหลวแม้ video_url หรือ user_id จะไม่ถูกส่งมา
    if err := c.ShouldBindJSON(&payload); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload", "details": err.Error( )})
        return
    }

    var quest entity.Quest
    db := config.DB()

    if err := db.First(&quest, id).Error; err != nil {
        c.JSON(http.StatusNotFound, gin.H{"error": "quest record not found"} )
        return
    }

    if payload.Title != "" { quest.Title = payload.Title }
	if payload.Description != "" { quest.Description = payload.Description }
	if payload.VideoURL != "" { quest.VideoURL = payload.VideoURL }
	if payload.Thumbnail != "" { quest.Thumbnail = payload.Thumbnail }
	if payload.Duration > 0 { quest.Duration = payload.Duration }
	if payload.Points > 0 { quest.Points = payload.Points }
	if payload.DayOfWeek != nil { quest.DayOfWeek = *payload.DayOfWeek }
	if payload.IsActive != nil { quest.IsActive = *payload.IsActive }
	if err := db.Save(&quest).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

    // // อัปเดตเฉพาะค่าที่ส่งมา ใช้ map เพื่อป้องกันการเขียนทับค่าเดิมด้วยค่าว่าง
    // updates := make(map[string]interface{})

    // if payload.Title != "" {
    //     updates["title"] = payload.Title
    // }
    // if payload.Description != "" {
    //     updates["description"] = payload.Description
    // }
    // if payload.VideoURL != "" {
    //     updates["video_url"] = payload.VideoURL
    // }
    // if payload.Thumbnail != "" {
    //     updates["thumbnail"] = payload.Thumbnail
    // }
    // if payload.Duration > 0 {
    //     updates["duration"] = payload.Duration
    // }
    // if payload.Points > 0 {
    //     updates["points"] = payload.Points
    // }
    // if payload.DayOfWeek != nil {
    //     updates["day_of_week"] = *payload.DayOfWeek
    // }
    // if payload.IsActive != nil {
    //     updates["is_active"] = *payload.IsActive
    // }

    // if len(updates) > 0 {
    //     if err := db.Model(&quest).Updates(updates).Error; err != nil {
    //         c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error( )})
    //         return
    //     }
    // }
    
    services.ActivityLog(c, 2, 12, quest.ID, services.GetTokenUser(c))
    c.JSON(http.StatusOK, gin.H{"message": "Quest updated", "data": quest} )
}

func Delete(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var quest entity.Quest
	if err := db.First(&quest, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	if err := db.Delete(&quest).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
     services.ActivityLog(c, 4, 12, quest.ID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Deleted", "id": quest.ID})
}

func UploadVideo(c *gin.Context) {
    file, err := c.FormFile("video")
    if err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Video file is required"})
        return
    }

    // Optional: Validate file type
    if file.Size > 100<<20 { // 100MB limit
        c.JSON(http.StatusBadRequest, gin.H{"error": "File too large"})
        return
    }

    // Save the file locally
   savePath := "./uploads/weeklyclip/" + file.Filename
		if err := c.SaveUploadedFile(file, savePath); err != nil {
    	c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save video"})
    	return
	}

	publicURL := "/uploads/weeklyclip/" + file.Filename

	c.JSON(http.StatusOK, gin.H{
    	"message": "Video uploaded successfully",
    	"url":     publicURL,
	})
}

