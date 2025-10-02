package media

import (
	"bytes"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"time"

	"github.com/gin-gonic/gin"
)

func UploadMedia(c *gin.Context) {
	mediaType := c.Param("type") // avatar, cover, icon, file, video

	validTypes := map[string]bool{
		"avatar": true,
		"cover":  true,
		"icon":   true,
		"file":   true,
		"video":  true,
		"exercise-food": true,
	}
	if !validTypes[mediaType] {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid media type"})
		return
	}

	// Pick field name based on type — keep old "video" key for backward compatibility
	fieldName := "file"
	if mediaType == "video" {
		if _, err := c.FormFile("video"); err == nil {
			fieldName = "video"
		}
	}

	file, err := c.FormFile(fieldName)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No file received"})
		return
	}

	// Limit video size (optional)
	if mediaType == "video" && file.Size > 100<<20 { // 100MB
		c.JSON(http.StatusBadRequest, gin.H{"error": "File too large"})
		return
	}

	// Hash for uniqueness
	src, err := file.Open()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to open uploaded file"})
		return
	}
	defer src.Close()

	fileName := fmt.Sprintf("%d_%s", time.Now().Unix(), file.Filename)
	savePath := fmt.Sprintf("uploads/%s/%s", mediaType, fileName)

	if err := os.MkdirAll(filepath.Dir(savePath), os.ModePerm); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create folder"})
		return
	}

	if err := c.SaveUploadedFile(file, savePath); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save file"})
		return
	}

	SERVER_URL := os.Getenv("SERVER")

	publicURL := fmt.Sprintf(SERVER_URL+"/%s", savePath)

	c.JSON(http.StatusOK, gin.H{
		"url":        publicURL,
		"file_name":  fileName,
		"media_type": mediaType,
	})
}

func SeedUploads(r *gin.Engine) {
	
	uploadsPath := filepath.Join("uploads")

	// ข้อมูลไฟล์เริ่มต้น
	filesToUpload := []struct {
		Type string
		Name string
	}{
		{"icon", "icon-daily.png"},
		{"icon", "icon-dumbbell.png"},
		{"icon", "icon-heart.png"},
		{"icon", "icon-sleepy.png"},
		{"icon", "icon-virus.png"},
		{"icon", "icon-other.png"},
		{"cover", "01.jpg"},
		{"cover", "02.jpg"},
		{"cover", "03.jpg"},
		{"cover", "04.jpg"},
		{"cover", "05.jpg"},
		{"cover", "06.jpg"},
	}

	for _, fileInfo := range filesToUpload {
		filePath := filepath.Join(uploadsPath, fileInfo.Type, fileInfo.Name)
		// ตรวจสอบว่าไฟล์มีอยู่จริงหรือไม่
		if _, err := os.Stat(filePath); os.IsNotExist(err) {
			fmt.Printf("File not found: %s\n", filePath)
			continue
		}

		// สร้าง request body สำหรับการอัปโหลด
		body := &bytes.Buffer{}
		writer := multipart.NewWriter(body)

		file, err := os.Open(filePath)
		if err != nil {
			fmt.Printf("Failed to open file %s: %v\n", filePath, err)
			continue
		}

		part, err := writer.CreateFormFile("file", fileInfo.Name) // ใช้ "file" เป็นชื่อ field
		if err != nil {
			fmt.Printf("Failed to create form file: %v\n", err)
			file.Close()
			continue
		}

		io.Copy(part, file)
		writer.Close()
		file.Close()

		// สร้าง HTTP Request เพื่อเรียก API ของตัวเอง
		req, err := http.NewRequest("POST", fmt.Sprintf("/upload/%s/seed", fileInfo.Type), body)
		if err != nil {
			fmt.Printf("Failed to create request: %v\n", err)
			continue
		}
		req.Header.Set("Content-Type", writer.FormDataContentType())

		// สร้าง Gin context สำหรับการเรียกฟังก์ชัน
		w := httptest.NewRecorder()
		ctx, _ := gin.CreateTestContext(w)
		ctx.Request = req

		// เรียกฟังก์ชัน UploadMedia โดยตรง
		UploadMedia(ctx)

		if w.Code != http.StatusOK {
			fmt.Printf("Failed to upload %s: %s\n", filePath, w.Body.String())
		} else {
			fmt.Printf("Successfully uploaded %s\n", filePath)
		}
	}
}
