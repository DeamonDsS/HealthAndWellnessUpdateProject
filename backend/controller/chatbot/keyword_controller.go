package chatbot

import (
	"encoding/csv"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/entity"
 )

// ⭐️ 1. สร้าง Struct ใหม่สำหรับข้อมูลดิบที่จะส่งให้ Frontend
type RawKeywordData struct {
	Keyword   string    `json:"keyword"`
	CreatedAt time.Time `json:"createdAt"`
}

type KeywordUsageData struct {
	Keyword   string    `json:"keyword"`
	CreatedAt time.Time `json:"createdAt"`
	Source    string    `json:"source"` // 'web' หรือ 'line'
}

func (cc *ChatbotController) GetAllKeywordData(c *gin.Context) {
	// --- ใช้ try-catch (defer-recover) เพื่อจัดการ Error ที่ไม่คาดคิด ---
	defer func() {
		if r := recover(); r != nil {
			fmt.Println("Recovered in GetAllKeywordData", r)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "An unexpected error occurred"} )
		}
	}()

	var keywords []entity.ChatKeyword

	// ⭐️ 2. ดึงข้อมูลทั้งหมดจากตาราง ChatKeyword โดยเลือกเฉพาะ Field ที่จำเป็น
	if err := cc.DB.Select("keyword", "created_at").Find(&keywords).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch keyword data"} )
		return
	}

	// ⭐️ 3. แปลงข้อมูลให้เป็น Struct ใหม่สำหรับ Response
	response := make([]RawKeywordData, len(keywords))
	for i, k := range keywords {
		response[i] = RawKeywordData{
			Keyword:   k.Keyword,
			CreatedAt: k.CreatedAt,
		}
	}

	// ถ้าไม่มีข้อมูล ให้ส่ง Array ว่างกลับไป
	if response == nil {
		response = []RawKeywordData{}
	}

	c.JSON(http.StatusOK, response )
}

// ExportKeywordData: ฟังก์ชันสำหรับ Export ข้อมูลเป็น CSV (ยังคงทำงานเหมือนเดิมได้)
func (cc *ChatbotController) ExportKeywordData(c *gin.Context) {
    var keywords []struct {
        Keyword string
        Count   int
    }

    if err := cc.DB.Model(&entity.ChatKeyword{}).
        Select("keyword, COUNT(keyword) as count").
        Group("keyword").
        Order("count DESC").
        Find(&keywords).Error; err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch data for export"})
        return
    }

    c.Header("Content-Description", "File Transfer")
    c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=keyword_analytics_%s.csv", time.Now().Format("2006-01-02")))
    c.Header("Content-Type", "text/csv; charset=utf-8")

    writer := csv.NewWriter(c.Writer)
    defer writer.Flush()

    // ⭐️ เขียน UTF-8 BOM ก่อน เพื่อให้ Excel อ่านภาษาไทยได้
    c.Writer.Write([]byte{0xEF, 0xBB, 0xBF})

    // เขียน Header
    writer.Write([]string{"Keyword", "Count"})

    // เขียนข้อมูล
    for _, k := range keywords {
        row := []string{k.Keyword, strconv.Itoa(k.Count)}
        if err := writer.Write(row); err != nil {
            log.Println("Error writing record to csv:", err)
            return
        }
    }
}

func (cc *ChatbotController) GetKeywordUsageAnalytics(c *gin.Context) {
	defer func() {
		if r := recover(); r != nil {
			log.Println("Recovered in GetKeywordUsageAnalytics", r)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "An unexpected error occurred"} )
		}
	}()

	var responseData []KeywordUsageData

	// --- ส่วนที่ 1: ดึงข้อมูลจาก Web (ตาราง chat_keywords) ---
	var webKeywords []entity.ChatKeyword
	if err := cc.DB.Model(&entity.ChatKeyword{}).Select("keyword", "created_at").Find(&webKeywords).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch web keyword data"} )
		return
	}
	for _, k := range webKeywords {
		responseData = append(responseData, KeywordUsageData{
			Keyword:   k.Keyword,
			CreatedAt: k.CreatedAt,
			Source:    "web",
		})
	}

	// --- ⭐️ [แก้ไข] ส่วนที่ 2: ดึงข้อมูลจาก LINE (ตาราง line_keyword_logs) ---

	// 1. สร้าง struct ชั่วคราวเพื่อรับข้อมูลจาก DB query โดยตรง
	type LineResult struct {
		Keyword   string
		Timestamp time.Time
	}
	var lineResults []LineResult

	// 2. ใช้ .Table() เพื่อระบุตาราง และ .Scan() เพื่อ map ผลลัพธ์ไปยัง struct ชั่วคราว
	if err := cc.DB.Table("line_keyword_logs").Select("keyword", "timestamp").Scan(&lineResults).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch line keyword data"} )
		return
	}

	// 3. วนลูปผลลัพธ์ที่ได้ และแปลงเป็น KeywordUsageData
	for _, res := range lineResults {
		responseData = append(responseData, KeywordUsageData{
			Keyword:   res.Keyword,
			CreatedAt: res.Timestamp, // ใช้ค่าจาก res.Timestamp โดยตรง
			Source:    "line",
		})
	}

	// ป้องกันการส่งค่า null กลับไป
	if responseData == nil {
		responseData = []KeywordUsageData{}
	}

	c.JSON(http.StatusOK, responseData )
}
