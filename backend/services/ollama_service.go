// services/ollama_service.go
package services

import (
	"net/http"
	"time"
    "os"
 )

// CheckOllamaStatus ตรวจสอบว่า Ollama service พร้อมใช้งานหรือไม่
// โดยจะคืนค่า "Online" หรือ "Offline"
func CheckOllamaStatus() string {
    // ดึง URL ของ Ollama จาก Environment Variable, ถ้าไม่มีให้ใช้ค่า Default
    ollamaURL := os.Getenv("OLLAMA_API_URL")
    if ollamaURL == "" {
    }

	// สร้าง HTTP client พร้อมตั้งค่า Timeout
	client := &http.Client{
		Timeout: 2 * time.Second, // ตั้ง Timeout ไว้สั้นๆ แค่ 2 วินาที
	}

	// ยิง GET request ไปที่ root path ของ Ollama
	// ปกติแล้ว Ollama จะตอบกลับด้วย "Ollama is running"
	resp, err := client.Get(ollamaURL )
	if err != nil {
		// ถ้ามี error (เช่น connection refused, timeout) แปลว่า Offline
		return "Offline"
	}
	defer resp.Body.Close()

	// ถ้าได้รับ response กลับมา (ไม่ว่าจะเป็น status code อะไรก็ตาม)
	// ให้ถือว่า Service มัน "Online" และพร้อมรับ request
	return "Online"
}

