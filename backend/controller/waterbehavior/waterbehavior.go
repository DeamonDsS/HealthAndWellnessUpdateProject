package waterbehavior

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"log"
	"os"

	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/utils/timeutil"
	"gorm.io/gorm"
)


type DailyData struct {
	Date   string  `json:"date"`
	Amount float64 `json:"amount"`
}

type ClusterResponse struct {
	UserID       int         `json:"user_id"`
	Cluster      int         `json:"cluster"`
	Label        string      `json:"label"`
	AvarageDaily float64     `json:"avg_daily"`
	Daily        []DailyData `json:"daily"`
	GoalML       int         `json:"goal_ml"`
	GoalHitRate  float64     `json:"goal_hit_rate"`
	ConsistencyCV float64    `json:"consistency_cv"`
	Reasons      []string    `json:"reasons"`
}

type DailyPayload struct {
	Amount int    `json:"amount"`
	Date   string `json:"date"`
}

type AIPayload struct {
	UserID int            `json:"user_id"`
	Daily  []DailyPayload `json:"daily"`
	GoalML int            `json:"goal_ml"`
}

// 7 days
func GetUserClustersWithUser(c *gin.Context) {
	db := config.DB()

	// --- 1. Get Authenticated User ID ---
	userIDInterface, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}
	userID, ok := userIDInterface.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID format in token"})
		return
	}

	// --- 2. Query the necessary data from the database ---
	var results []struct {
		Amount int
		Date   time.Time
	}

	endDate := timeutil.Today()
	startDate := endDate.AddDate(0, 0, -6)

	db.Table("waterintakes as w").
		Select("w.amount, d.date").
		Joins("JOIN dailylogs as d ON w.dailylog_id = d.id").
		Where("d.user_id = ? AND d.date BETWEEN ? AND ? AND w.deleted_at IS NULL AND d.deleted_at IS NULL", userID, startDate.Format("2006-01-02"), endDate.Format("2006-01-02")).
		Scan(&results)

	// --- 3. Build the clean payload for the AI service ---
	minML, _ := CalculatePersonalizedWaterGoal(db, userID)
	payload := AIPayload{
			UserID: int(userID),
			Daily:  []DailyPayload{},
			GoalML: minML,
	}

	for _, r := range results {
		payload.Daily = append(payload.Daily, DailyPayload{
			Amount: r.Amount,
			Date:   r.Date.Format("2006-01-02"),
		})
	}

	jsonData, err := json.Marshal(payload)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create JSON payload"})
		return
	}

	log.Printf("DEBUG: Sending JSON to Python: %s", string(jsonData))

	// --- 4. Call Python AI Service ---
	pythonServiceURL := os.Getenv("PYTHON_AI_SERVICE_URL")
	if pythonServiceURL == "" {
		pythonServiceURL = "http://127.0.0.1:8000/water-behavior"
	}

	var aiClient = &http.Client{Timeout: 10 * time.Second}
	resp, err := aiClient.Post(pythonServiceURL, "application/json", bytes.NewBuffer(jsonData))
	if err != nil {
		log.Printf("ERROR calling Python service: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to call Python service", "details": err.Error()})
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		log.Printf("ERROR from Python service (status %d): %s", resp.StatusCode, string(body))
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Python service returned an error", "status": resp.StatusCode, "details": string(body)})
		return
	}

	// --- 5. Return Python response to the frontend ---
	var clusterResponse ClusterResponse
	if err := json.NewDecoder(resp.Body).Decode(&clusterResponse); err != nil {
		log.Printf("ERROR parsing Python response: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to parse Python response", "details": err.Error()})
		return
	}

	c.JSON(http.StatusOK, clusterResponse)
}

// Structs ที่ใช้ภายในฟังก์ชันนี้
type HealthStatForGoal struct {
	WeightKg        float64
	ChronicDiseases []entity.ChronicDisease `gorm:"many2many:healthstats_chronic_diseases;"`
}

type DiseaseWaterIntakeResult struct {
	MinIntakeLiters float64
	MaxIntakeLiters float64
	Notes           string
}

// คำนวณเป้าหมายการดื่มน้ำที่เหมาะสมสำหรับผู้ใช้
func CalculatePersonalizedWaterGoal(db *gorm.DB, userID uint) (minML int, maxML int) {
	const DEFAULT_MIN_ML = 1500
	const DEFAULT_MAX_ML = 2500

	var healthStat HealthStatForGoal

	err := db.Model(&entity.Healthstats{}).
		Preload("ChronicDiseases").
		Where("user_id = ?", userID).
		Order("date_recorded desc").
		First(&healthStat).Error

	if err != nil {
		// กรณีที่หาข้อมูลสุขภาพไม่เจอเลย
		if errors.Is(err, gorm.ErrRecordNotFound) {
			log.Printf("INFO: No health stat record found for user %d. Using default goal: %d-%d ml", userID, DEFAULT_MIN_ML, DEFAULT_MAX_ML)
			return DEFAULT_MIN_ML, DEFAULT_MAX_ML
		}
		// กรณีเกิด error อื่นๆ ที่ไม่ใช่หาไม่เจอ
		log.Printf("WARN: An unexpected error occurred while fetching health stats for user %d. Using default goal. Error: %v", userID, err)
		return DEFAULT_MIN_ML, DEFAULT_MAX_ML
	}

	// ถ้าพบข้อมูลสุขภาพ แต่ไม่มีโรคประจำตัว
	if len(healthStat.ChronicDiseases) == 0 {
		if healthStat.WeightKg > 0 {
			minML = int(healthStat.WeightKg * 30)
			maxML = int(healthStat.WeightKg * 35)
			log.Printf("INFO: User %d has no chronic diseases. Calculated goal based on weight (%.1f kg): %d-%d ml", userID, healthStat.WeightKg, minML, maxML)
			return minML, maxML
		}
		// ถ้ามีข้อมูลสุขภาพ แต่ไม่มีน้ำหนัก
		log.Printf("INFO: Health stat found for user %d but no weight recorded. Using default goal.", userID)
		return DEFAULT_MIN_ML, DEFAULT_MAX_ML
	}

	// --- ถ้ามีโรคประจำตัว, ดำเนินการต่อ ---
	log.Printf("INFO: User %d has chronic diseases. Fetching water intake guidelines.", userID)
	var diseaseIDs []uint
	for _, disease := range healthStat.ChronicDiseases {
		diseaseIDs = append(diseaseIDs, disease.ID)
	}

	var diseaseIntakes []DiseaseWaterIntakeResult
	db.Model(&entity.DiseaseWaterIntake{}).
		Where("chronic_disease_id IN ?", diseaseIDs).
		Find(&diseaseIntakes)

	if len(diseaseIntakes) == 0 {
		log.Printf("WARN: No specific water intake guideline found for diseases of user %d. Falling back to weight-based calculation.", userID)
		if healthStat.WeightKg > 0 {
			minML = int(healthStat.WeightKg * 30)
			maxML = int(healthStat.WeightKg * 35)
			return minML, maxML
		}
		return DEFAULT_MIN_ML, DEFAULT_MAX_ML
	}

	finalMinLiters := 0.0
	finalMaxLiters := 100.0
	applied := false

	for _, intake := range diseaseIntakes {
		if intake.MaxIntakeLiters == 0 { // โรคที่คิดตามน้ำหนัก ไม่มีช่วงตายตัว
			continue
		}
		applied = true
		if intake.MinIntakeLiters > finalMinLiters {
			finalMinLiters = intake.MinIntakeLiters
		}
		if intake.MaxIntakeLiters < finalMaxLiters {
			finalMaxLiters = intake.MaxIntakeLiters
		}
	}

	if !applied { // มีแต่โรคที่คิดตามน้ำหนัก
		if healthStat.WeightKg > 0 {
			return int(healthStat.WeightKg * 30), int(healthStat.WeightKg * 35)
		}
		return DEFAULT_MIN_ML, DEFAULT_MAX_ML
	}

	if finalMinLiters > finalMaxLiters {
		finalMinLiters = finalMaxLiters
	}

	minML = int(finalMinLiters * 1000)
	maxML = int(finalMaxLiters * 1000)

	// โรคที่มีแต่เพดานสูงสุด (min = 0) ทำให้เป้าเป็น 0 -> ไม่ได้แต้ม/streak
	// ใช้ค่าตามน้ำหนัก แต่ไม่เกินเพดานของโรค
	if minML <= 0 {
		base := DEFAULT_MIN_ML
		if healthStat.WeightKg > 0 {
			base = int(healthStat.WeightKg * 30)
		}
		if base > maxML {
			base = maxML
		}
		minML = base
	}

	log.Printf("INFO: Determined personalized goal for user %d based on disease guidelines: %d-%d ml", userID, minML, maxML)
	return minML, maxML
}

// Payload ที่จะส่งไป Python สำหรับผู้ใช้หลายคน
type AIPayloadAdmin struct {
	Users []AIPayload `json:"users"` // ใช้ AIPayload เดิมมาซ้อนกันเป็น Array
}


// Struct ชั่วคราวสำหรับเก็บข้อมูลดิบจาก DB
type UserWaterRecord struct {
	UserID uint      `json:"user_id"`
	Amount int       `json:"amount"`
	Date   time.Time `json:"date"`
}

// GetClusterForAllUsers ดึงข้อมูลการดื่มน้ำของผู้ใช้ทั้งหมดสำหรับ Admin Dashboard
func GetClusterForAllUsers(c *gin.Context) {
	db := config.DB()

	// --- 2. ดึงข้อมูลการดื่มน้ำของ "ผู้ใช้ทุกคน" ใน 7 วันล่าสุด ---
	var records []UserWaterRecord
	endDate := timeutil.Today()
	startDate := endDate.AddDate(0, 0, -6)

	db.Table("waterintakes as w").
		Select("d.user_id, w.amount, d.date").
		Joins("JOIN dailylogs as d ON w.dailylog_id = d.id").
		Where("d.date BETWEEN ? AND ? AND w.deleted_at IS NULL AND d.deleted_at IS NULL", startDate.Format("2006-01-02"), endDate.Format("2006-01-02")).
		Order("d.user_id, d.date"). // จัดเรียงเพื่อให้ง่ายต่อการจัดกลุ่ม
		Scan(&records)

	if len(records) == 0 {
		c.JSON(http.StatusOK, []ClusterResponse{})
		return
	}

	// --- 3. จัดกลุ่มข้อมูลตาม User ID ---
	// สร้าง Map เพื่อจัดกลุ่มข้อมูลของแต่ละ User
	userMap := make(map[uint][]DailyPayload)
	for _, r := range records {
		userMap[r.UserID] = append(userMap[r.UserID], DailyPayload{
			Amount: r.Amount,
			Date:   r.Date.Format("2006-01-02"),
		})
	}

	// --- 4. สร้าง Payload ที่จะส่งไป Python ---
	adminPayload := AIPayloadAdmin{
		Users: []AIPayload{},
	}
	for userID, dailyData := range userMap {
		minML, _ := CalculatePersonalizedWaterGoal(db, userID)
		adminPayload.Users = append(adminPayload.Users, AIPayload{
			UserID: int(userID),
			Daily:  dailyData,
			GoalML: minML,
		})
	}

	jsonData, err := json.Marshal(adminPayload)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create admin JSON payload"})
		return
	}

	log.Printf("DEBUG: Sending Admin JSON to Python: %s", string(jsonData))

	// --- 5. เรียกใช้ Python Service (Endpoint ใหม่) ---
	pythonServiceURL := os.Getenv("PYTHON_AI_SERVICE_URL_ADMIN")
	if pythonServiceURL == "" {
		// ใช้ Endpoint ใหม่ที่เราสร้างใน Python
		pythonServiceURL = "http://127.0.0.1:8000/water-behavior"
	}
	var aiClient = &http.Client{Timeout: 10 * time.Second}
	resp, err := aiClient.Post(pythonServiceURL, "application/json", bytes.NewBuffer(jsonData))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to call Python service for admin", "details": err.Error()})
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		c.JSON(resp.StatusCode, gin.H{"error": "Python service returned an error for admin", "details": string(body)})
		return
	}

	var allClusters []ClusterResponse 
	if err := json.NewDecoder(resp.Body).Decode(&allClusters); err != nil {
		// ถ้าเกิด Error แสดงว่า Python อาจจะไม่ได้ส่ง Array กลับมา
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to parse admin response from Python", "details": err.Error()})
		return
	}

	// ส่งข้อมูล Slice ที่ถอดรหัสได้กลับไปโดยตรง
	c.JSON(http.StatusOK, allClusters)
}
