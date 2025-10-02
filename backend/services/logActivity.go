package services

import (
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
)

func ActivityLog(c *gin.Context, actionID uint, targetTypeID uint, targetID uint, userID *uint) {
	db := config.DB()

	clientIP := c.ClientIP()

	logEntry := entity.ActivityLog{
		ActionID:     actionID,
		TargetTypeID: targetTypeID,
		TargetID:     targetID,
		UserID:       userID,
		IPAddress:    clientIP,
	}

	if userID != nil {
		log.Printf("Logging activity for userID: %d", *userID)
	} else {
		log.Println("Logging anonymous activity")
	}

	if err := db.Create(&logEntry).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
	}
}
