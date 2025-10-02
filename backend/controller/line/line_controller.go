// controller/line/line_controller.go
package line

import (
	"bytes"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/entity"
	"github.com/healthy/services" // Import service ของ Telegram
	"github.com/line/line-bot-sdk-go/v7/linebot"
	"gorm.io/gorm"
)

// Struct สำหรับ Request ไปยัง Python Service
type RagRequest struct {
	UserID   string `json:"user_id"`
	Question string `json:"question"`
}

// Struct สำหรับ Response จาก Python Service (แก้ไขให้มี Category)
type RagResponse struct {
	Answer            string   `json:"answer"`
	Category          string   `json:"category"`
	MatchedKeyword    string   `json:"matched_keyword"` 
	ExtractedKeywords []string `json:"extracted_keywords"`
}

// แก้ไข LineController ให้มี TelegramNotifier
type LineController struct {
	Bot              *linebot.Client
	RagServiceURL    string
	DB               *gorm.DB
	TelegramNotifier *services.TelegramNotifier
}

// แก้ไข NewLineController ให้รับ TelegramNotifier เข้ามา
func NewLineController(bot *linebot.Client, ragServiceURL string, db *gorm.DB, notifier *services.TelegramNotifier) *LineController {
	if ragServiceURL == "" {
		ragServiceURL = os.Getenv("RAG_API_URL")
		log.Printf("Warning: RAG Service URL was empty, using default: %s", ragServiceURL)
	}

	return &LineController{
		Bot:              bot,
		RagServiceURL:    ragServiceURL,
		DB:               db,
		TelegramNotifier: notifier,
	}
}

// HandleWebhook คือหัวใจหลักที่รวม Logic ทั้งหมด
func (ctrl *LineController) HandleWebhook(c *gin.Context) {
	events, err := ctrl.Bot.ParseRequest(c.Request)
	if err != nil {
		if err == linebot.ErrInvalidSignature {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid signature"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Internal server error"})
		}
		return
	}

	for _, event := range events {
		if event.Type == linebot.EventTypeMessage {
			switch message := event.Message.(type) {
			case *linebot.TextMessage:
				userQuestion := message.Text
				userID := event.Source.UserID
				log.Printf("[LINE] Received message from user %s: %s", userID, userQuestion)

				// --- ⭐️ [แก้ไข] แยกตัวแปรให้ชัดเจน ⭐️ ---
				var answer string
				var keywordForDatabase string // สำหรับบันทึก Log
				var matchedKeyword string     // สำหรับส่งไป Telegram
				isEmergency := false

				// 1. เรียก Python Service
				ragResponse, err := ctrl.getAnswerFromRagService(userQuestion, userID)

				// 2. ตรวจสอบผลลัพธ์และเตรียมข้อมูล
				if err != nil {
					// --- กรณีเรียก Python ไม่สำเร็จ ---
					log.Printf("[LINE ERROR] Failed to get answer from RAG service: %v", err)
					answer = "ขออภัยค่ะ ระบบกำลังมีปัญหา โปรดลองอีกครั้งในภายหลัง"
					keywordForDatabase = userQuestion // ใช้ประโยคเต็มสำหรับ Log
					matchedKeyword = ""               // ไม่มีคีย์เวิร์ดที่แมตช์
				} else {
					// --- กรณีเรียก Python สำเร็จ ---
					answer = ragResponse.Answer
					matchedKeyword = ragResponse.MatchedKeyword // ⭐️ ใช้คีย์เวิร์ดที่แมตช์จริง

					// ตรวจสอบเคสฉุกเฉิน
					if ragResponse.Category == "Emergency" {
						isEmergency = true
						log.Printf("🚨 [LINE EMERGENCY] User %s triggered emergency keyword: '%s'", userID, matchedKeyword)
						go func() {
							// ⭐️ ส่งคีย์เวิร์ดที่แมตช์จริงไป Telegram
							ctrl.TelegramNotifier.SendLineEmergencyAlert(
								userID,
								userQuestion,
								matchedKeyword, // ใช้คีย์เวิร์ดที่แมตช์จริง
							)
						}()
					}

					// ⭐️ เตรียมข้อมูลสำหรับบันทึก Database
					if matchedKeyword != "" {
						// ถ้ามีคีย์เวิร์ดที่แมตช์ ให้ใช้คีย์เวิร์ดนั้น
						keywordForDatabase = matchedKeyword
					} else if len(ragResponse.ExtractedKeywords) > 0 {
						// ถ้าไม่มีคีย์เวิร์ดที่แมตช์ แต่มีคีย์เวิร์ดที่สกัดได้ ให้ใช้คีย์เวิร์ดแรก
						keywordForDatabase = ragResponse.ExtractedKeywords[0]
					} else {
						// ถ้าไม่มีข้อมูลใดเลย ให้ใช้ประโยคเต็ม
						keywordForDatabase = userQuestion
					}
				}

				// 3. ⭐️ บันทึก Log (ใช้คีย์เวิร์ดที่เหมาะสมสำหรับ Database)
				go ctrl.saveKeywordLog(keywordForDatabase, userID, isEmergency)

				// 4. ส่งคำตอบกลับไปให้ผู้ใช้
				if _, err = ctrl.Bot.ReplyMessage(event.ReplyToken, linebot.NewTextMessage(answer)).Do(); err != nil {
					log.Printf("[LINE ERROR] Failed to reply message: %v", err)
				}
			}
		}
	}

	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

// ฟังก์ชันสำหรับเรียก Python Service (เหมือนเดิม)
func (ctrl *LineController) getAnswerFromRagService(question string, userID string) (*RagResponse, error) {
	ragURL := ctrl.RagServiceURL + "/line/webhook"

	requestBody, err := json.Marshal(RagRequest{
		UserID:   userID,
		Question: question,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to marshal request body: %w", err)
	}

	log.Printf("[RAG Call] Calling RAG service at: %s", ragURL)

	client := &http.Client{Timeout: time.Second * 30}
	resp, err := client.Post(ragURL, "application/json", bytes.NewBuffer(requestBody))
	if err != nil {
		return nil, fmt.Errorf("failed to call RAG service: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("RAG service returned non-200 status: %d", resp.StatusCode)
	}

	var ragResp RagResponse
	if err := json.NewDecoder(resp.Body).Decode(&ragResp); err != nil {
		return nil, fmt.Errorf("failed to decode RAG service response: %w", err)
	}

	log.Printf("[RAG Response] Category: '%s', MatchedKeyword: '%s', Answer: '%.50s...'", 
		ragResp.Category, ragResp.MatchedKeyword, ragResp.Answer)
	return &ragResp, nil
}

// ฟังก์ชันสำหรับบันทึก Log (เหมือนเดิม)
func (ctrl *LineController) saveKeywordLog(keyword string, lineUserID string, isEmergency bool) {
	logEntry := entity.LineKeywordLog{
		LineUserID:  lineUserID,
		Keyword:     keyword,
		IsEmergency: isEmergency,
		Timestamp:   time.Now(),
	}

	if err := ctrl.DB.Create(&logEntry).Error; err != nil {
		log.Printf("[DB ERROR] Failed to save keyword log: %v", err)
	} else {
		log.Printf("[DB LOG] Successfully logged keyword '%s' for user: %s (Emergency: %t)", keyword, lineUserID, isEmergency)
	}
}

// (Optional) Endpoint สำหรับ Admin ดู Log
func (ctrl *LineController) GetRecentLogs(c *gin.Context) {
	var logs []entity.LineKeywordLog
	if err := ctrl.DB.Order("timestamp desc").Limit(100).Find(&logs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve logs"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": logs})
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}