// controller/chatbot/document_controller.go

package chatbot

import (
	"fmt"
	"log"
	"net/http"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
)

type DocumentController struct {
	RAGService *services.RAGService
}

func NewDocumentController(ragService *services.RAGService) *DocumentController {
	return &DocumentController{
		RAGService: ragService,
	}
}
func (dc *DocumentController) UploadDocument(c *gin.Context) {
	log.Printf("=== Upload Document Request ===")
	log.Printf("Content-Type: %s", c.GetHeader("Content-Type"))
	log.Printf("Content-Length: %s", c.GetHeader("Content-Length"))

	// 1. ตรวจสอบ category
	category := c.PostForm("category")
	if category == "" {
		log.Printf("❌ Missing category in form data")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Category is required"})
		return
	}
	log.Printf("📂 Category: %s", category)

	// 2. ตรวจสอบไฟล์
	file, err := c.FormFile("file")
	if err != nil {
		log.Printf("❌ File error: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "File not provided or invalid: " + err.Error()})
		return
	}

	log.Printf("📄 File received:")
	log.Printf("  - Name: %s", file.Filename)
	log.Printf("  - Size: %d bytes (%.2f MB)", file.Size, float64(file.Size)/(1024*1024))

	// 3. ตรวจสอบขนาดไฟล์
	maxSize := int64(10 * 1024 * 1024) // 10MB
	if file.Size > maxSize {
		log.Printf("❌ File too large: %d bytes (max %d bytes)", file.Size, maxSize)
		c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "File too large (max 10MB)"})
		return
	}

	if file.Size == 0 {
		log.Printf("❌ File is empty")
		c.JSON(http.StatusBadRequest, gin.H{"error": "File is empty"})
		return
	}

	// 4. ตรวจสอบประเภทไฟล์
	allowedExtensions := map[string]bool{
		".pdf":  true,
		".docx": true,
		".doc":  true,
		".txt":  true,
		".csv":  true,
	}

	ext := strings.ToLower(filepath.Ext(file.Filename))
	if !allowedExtensions[ext] {
		log.Printf("❌ Invalid file extension: %s", ext)
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("File type not allowed: %s", ext)})
		return
	}

	// 5. ส่งต่อไปยัง Python service
	log.Printf("🚀 Forwarding to Python service...")
	response, err := dc.RAGService.ForwardDocument(file, category)
	if err != nil {
		log.Printf("❌ Forward failed: %v", err)
		if apiErr, ok := err.(*services.APIError); ok {
			c.JSON(apiErr.StatusCode, gin.H{"error": apiErr.Message})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		}
		return
	}

	db := config.DB()
	newDoc := entity.Document{
		Filename: file.Filename,
		Category: category,
	}

	if err := db.Create(&newDoc).Error; err != nil {
		log.Printf("[ERROR] Failed to create document record in DB: %v", err)
	}


	services.ActivityLog(c, 1, 17, newDoc.ID, services.GetTokenUser(c))

	log.Printf("✅ Upload successful")
	c.JSON(http.StatusOK, response)
}

func (dc *DocumentController) ListDocuments(c *gin.Context) {
	response, err := dc.RAGService.ListDocuments()
	if err != nil {
		if apiErr, ok := err.(*services.APIError); ok {
			c.JSON(apiErr.StatusCode, gin.H{"error": apiErr.Message})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to list documents", "details": err.Error()})
		}
		return
	}
	c.JSON(http.StatusOK, response) // ส่ง response จาก Python กลับไปตรงๆ
}

func (dc *DocumentController) DeleteDocument(c *gin.Context) {
	var req struct {
		Source string `json:"source" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: 'source' is required"} )
		return
	}

	db := config.DB()
	var docToDelete entity.Document
	// ค้นหาเอกสารในฐานข้อมูล (รวมถึงเอกสารที่ถูก soft-delete ไปแล้ว ถ้ามี)
	if err := db.Unscoped().Where("filename = ?", req.Source).First(&docToDelete).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Document record not found in database"} )
		return
	}

	// (Optional) ลบเอกสารออกจาก RAG Service (ถ้ามี)
	// ส่วนนี้ขึ้นอยู่กับว่า RAG Service ของคุณจัดการกับการลบอย่างไร
	// ถ้าการเรียกซ้ำไม่มีปัญหา ก็คงไว้ได้
	response, err := dc.RAGService.DeleteDocument(req.Source)
	if err != nil {
		// จัดการกับ error จาก RAG service แต่ไม่จำเป็นต้องหยุดการทำงาน
		// อาจจะแค่ log ไว้ แต่ยังคงดำเนินการลบใน database ต่อไป
		log.Printf("Warning: Failed to delete document from RAG service, but proceeding with DB deletion. Error: %v", err)
	}

	// --- จุดที่แก้ไข ---
	// ทำการ Hard Delete โดยใช้ Unscoped()
	if err := db.Unscoped().Delete(&docToDelete).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to permanently delete document from database", "details": err.Error( )})
		return
	}

	// บันทึก ActivityLog โดยใช้ ID ที่ได้จากตาราง Documents
	// เรายังคงใช้ docToDelete.ID ได้ เพราะข้อมูลยังอยู่ใน memory ก่อนที่จะถูกลบไป
	services.ActivityLog(c, 4, 17, docToDelete.ID, services.GetTokenUser(c))

	// ส่ง response กลับไป (อาจจะเป็น response จาก RAG หรือ response สำเร็จที่สร้างขึ้นเอง)
	if response == nil {
		response = gin.H{"message": "Document permanently deleted successfully"}
	}
	c.JSON(http.StatusOK, response )
}
