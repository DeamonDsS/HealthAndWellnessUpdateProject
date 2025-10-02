// controller/service/service_controller.go
package chatbot

import (
	"errors"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/healthy/entity" // ตรวจสอบว่า path ถูกต้อง
	"gorm.io/gorm"
)

// ServiceController จัดการ request ที่มาจาก service อื่นๆ
type ServiceController struct {
	DB *gorm.DB
}

// NewServiceController สร้าง instance ของ ServiceController
func NewServiceController(db *gorm.DB) *ServiceController {
	return &ServiceController{DB: db}
}

// --- ฟังก์ชันสำหรับดึงข้อมูลสุขภาพ ---
// GET /api/v1/service/users/:id/health-profile
func (ctrl *ServiceController) GetLatestHealthProfileByUserID(c *gin.Context) {
	userID := c.Param("id")
	var stat entity.Healthstats

	// ใช้ Preload เพื่อดึงข้อมูลโรคประจำตัว (ChronicDiseases) มาด้วย
	// และเรียงตาม date_recorded เพื่อเอาอันล่าสุด
	if result := ctrl.DB.Preload("ChronicDiseases").
		Where("user_id = ?", userID).
		Order("date_recorded desc").
		First(&stat); result.Error != nil {

		// ถ้าไม่เจอข้อมูล ให้ตอบกลับเป็น JSON null ซึ่งเป็นพฤติกรรมที่ถูกต้อง
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusOK, nil )
			return
		}

		// กรณีเกิด Error อื่นๆ
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error( )})
		return
	}

	c.JSON(http.StatusOK, stat )
}

// --- ฟังก์ชันสำหรับดึงวิดีโอ ---
// GET /api/v1/service/active-quests
func (ctrl *ServiceController) GetAllQuests(c *gin.Context) {
	var quests []entity.Quest

	// 1. ทำการ Query ข้อมูลจากฐานข้อมูล
	// กรองเฉพาะเควสที่มี is_active เป็น true
	result := ctrl.DB.Where("is_active = ?", true).Find(&quests)

	// 2. ตรวจสอบ Error ที่เกิดจากการ Query
	if result.Error != nil {
		// ตรวจสอบว่าเป็น Error "ไม่พบข้อมูล" หรือไม่
		// gorm.ErrRecordNotFound จะเกิดขึ้นเมื่อใช้ .First(), .Last(), .Take()
		// แต่สำหรับ .Find() มันจะไม่คืน Error นี้ แต่จะคืน slice ว่างแทน
		// อย่างไรก็ตาม การตรวจสอบไว้ก็ไม่เสียหายเผื่อมีการเปลี่ยนไปใช้ .First() ในอนาคต
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			// ในกรณีของ GetAll การส่ง Array ว่างและ 200 OK ถือว่าเหมาะสมที่สุด
			c.JSON(http.StatusOK, []entity.Quest{} )
			return
		}

		// หากเป็น Error อื่นๆ (เช่น ติดต่อ DB ไม่ได้, syntax error)
		// ให้บันทึก Log ไว้เพื่อให้นักพัฒนาตรวจสอบ
		log.Printf("Database error on GetAllQuests: %v", result.Error)

		// ส่งข้อความทั่วไปให้ผู้ใช้ ไม่ต้องบอกรายละเอียดของ Error
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not retrieve quests due to a server error."} )
		return
	}

	// 3. ส่งข้อมูลที่ได้กลับไป (ซึ่งจะเป็น [] ถ้าไม่พบข้อมูล)
	// GORM จะคืน slice ว่าง (non-nil) หากไม่พบข้อมูล, ซึ่งเมื่อแปลงเป็น JSON จะได้ `[]`
	c.JSON(http.StatusOK, quests )
}


// --- ฟังก์ชันสำหรับแปลง SessionID เป็น UserID ---
// GET /api/v1/service/chat-sessions/:sessionId/user
func (ctrl *ServiceController) GetUserIDBySessionID(c *gin.Context) {
	sessionIDStr := c.Param("sessionId")

	// สร้าง struct ชั่วคราวเพื่อรับแค่ UserID
	var session struct {
		UserID uint `json:"user_id"`
	}

	// ค้นหาในตาราง chat_sessions (โปรดตรวจสอบชื่อตารางของคุณ)
	if err := ctrl.DB.Table("chat_sessions").Select("user_id").Where("id = ?", sessionIDStr).First(&session).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"} )
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"} )
		return
	}

	c.JSON(http.StatusOK, gin.H{"user_id": session.UserID} )
}


func (ctrl *ServiceController) GetAllArticlesForService(c *gin.Context) {
	var articles []entity.Article

	// 1. Query ข้อมูลบทความ
	// เราจะดึงเฉพาะฟิลด์ที่จำเป็นสำหรับ RAG service เพื่อลดขนาดข้อมูล
	// และกรองเอาเฉพาะบทความที่ได้รับการอนุมัติแล้ว (StatusID = 3)
	// ⭐️ หมายเหตุ: โปรดตรวจสอบให้แน่ใจว่า StatusID สำหรับ "Approved" คือ 3 จริงๆ ⭐️
	result := ctrl.DB.Select("id", "title", "description", "contents").
		Where("status_id = ?", 3).
		Find(&articles)

	// 2. ตรวจสอบ Error
	if result.Error != nil {
		log.Printf("Database error on GetAllArticlesForService: %v", result.Error)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not retrieve articles."} )
		return
	}

	// 3. ส่งข้อมูลกลับไป (ถ้าไม่พบข้อมูล จะได้ Array ว่าง `[]` ซึ่งถูกต้องแล้ว)
	c.JSON(http.StatusOK, articles )
}
