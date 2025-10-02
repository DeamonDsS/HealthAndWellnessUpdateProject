package chatbot

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/entity"
 )

// FeedbackAnalyticsResponse คือโครงสร้างข้อมูลหลักสำหรับหน้า Feedback Analytics
type FeedbackAnalyticsResponse struct {
	Summary          FeedbackSummary      `json:"summary"`
	TopDisliked      []TopDislikedQuestion `json:"top_disliked"`
}

// FeedbackSummary เก็บข้อมูลสรุปจำนวน Like/Dislike
type FeedbackSummary struct {
	Likes     int `json:"likes"`
	Dislikes  int `json:"dislikes"`
	NotRated  int `json:"not_rated"`
}

// TopDislikedQuestion เก็บข้อมูลคำถามที่ถูก Dislike บ่อย
type TopDislikedQuestion struct {
	Question    string `json:"question"`
	DislikeCount int    `json:"dislike_count"`
}

// (ฟังก์ชัน Controller จะตามมาในขั้นตอนถัดไป)
// controller/chatbot/feedback_controller.go

// GetFeedbackAnalytics คำนวณและส่งข้อมูลสรุป Feedback
func (cc *EvaluationController) GetFeedbackAnalytics(c *gin.Context) {
	period := c.DefaultQuery("period", "day")
	
	var startTime time.Time
	now := time.Now()
	switch period {
	case "week":
		startTime = now.AddDate(0, 0, -7)
	case "month":
		startTime = now.AddDate(0, -1, 0)
	default: // "day"
		startTime = now.AddDate(0, 0, -1)
	}

	baseQuery := cc.DB.Model(&entity.ChatMessage{}).
		Where("role = ?", entity.RoleAssistant).
		Where("created_at >= ?", startTime)

	// 1. คำนวณสรุป Feedback (Likes, Dislikes, Not Rated)
	var summary FeedbackSummary
	err := baseQuery.
		Select("SUM(CASE WHEN feedback_status = 1 THEN 1 ELSE 0 END) as likes, " +
			   "SUM(CASE WHEN feedback_status = -1 THEN 1 ELSE 0 END) as dislikes, " +
			   "SUM(CASE WHEN feedback_status = 0 THEN 1 ELSE 0 END) as not_rated").
		Row().Scan(&summary.Likes, &summary.Dislikes, &summary.NotRated)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to calculate feedback summary"} )
		return
	}

	// 2. ดึงข้อมูลคำถามที่ถูก Dislike มากที่สุด 5 อันดับ
	var topDisliked []TopDislikedQuestion
	err = cc.DB.Model(&entity.ChatMessage{}).
		Select("content as question, COUNT(*) as dislike_count").
		Where("role = ?", entity.RoleAssistant).
		Where("feedback_status = ?", -1).
		Where("created_at >= ?", startTime).
		Group("content").
		Order("dislike_count DESC").
		Limit(5).
		Scan(&topDisliked).Error

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch top disliked questions"} )
		return
	}

	// สร้าง Response
	response := FeedbackAnalyticsResponse{
		Summary:     summary,
		TopDisliked: topDisliked,
	}

	c.JSON(http.StatusOK, response )
}
