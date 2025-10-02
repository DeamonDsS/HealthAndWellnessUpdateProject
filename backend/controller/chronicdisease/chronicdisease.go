package chronicdisease

import (
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"

)

// Payload สำหรับรับ JSON
type ChronicDiseasePayload struct {
	Name string `json:"name" binding:"required"`
}

// ------------------------ GET ------------------------

// GET /chronic-diseases
func GetAll(c *gin.Context) {
	log.Println("🔵 GetAll chronic diseases called")
	
	var diseases []entity.ChronicDisease
	db := config.DB()

	if result := db.Find(&diseases); result.Error != nil {
		log.Printf("❌ Database error in GetAll: %v", result.Error)
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	log.Printf("✅ Found %d chronic diseases", len(diseases))
	c.JSON(http.StatusOK, diseases)
}

// GET /chronic-diseases/:id
func Get(c *gin.Context) {
	id := c.Param("id")
	log.Printf("🔵 Get chronic disease by ID: %s", id)
	
	var disease entity.ChronicDisease
	db := config.DB()

	if err := db.First(&disease, id).Error; err != nil {
		log.Printf("❌ Record not found for ID: %s, error: %v", id, err)
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	log.Printf("✅ Found chronic disease: %s", disease.Name)
	c.JSON(http.StatusOK, disease)
}

// ------------------------ POST ------------------------

// POST /chronic-diseases
func Create(c *gin.Context) {
	log.Println("🟢 Create chronic disease called")
	
	var payload ChronicDiseasePayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		log.Printf("❌ Invalid payload: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload", "details": err.Error()})
		return
	}

	log.Printf("📝 Creating chronic disease with name: %s", payload.Name)

	disease := entity.ChronicDisease{
		Name: payload.Name,
	}

	db := config.DB()
	if err := db.Create(&disease).Error; err != nil {
		log.Printf("❌ Database error in Create: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	log.Printf("✅ Created chronic disease with ID: %d, Name: %s", disease.ID, disease.Name)
	c.JSON(http.StatusCreated, gin.H{
		"message": "Chronic disease created", 
		"data": disease,
	})
}

// ------------------------ PUT ------------------------

// PUT /chronic-diseases/:id
func Update(c *gin.Context) {
	id := c.Param("id")
	log.Printf("🔄 Update chronic disease ID: %s", id)
	
	var payload ChronicDiseasePayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		log.Printf("❌ Invalid payload for update: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload", "details": err.Error()})
		return
	}

	var disease entity.ChronicDisease
	db := config.DB()
	
	if err := db.First(&disease, id).Error; err != nil {
		log.Printf("❌ Record not found for update, ID: %s, error: %v", id, err)
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	oldName := disease.Name
	disease.Name = payload.Name

	if err := db.Save(&disease).Error; err != nil {
		log.Printf("❌ Database error in Update: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update chronic disease"})
		return
	}

	log.Printf("✅ Updated chronic disease ID: %d, Name: %s -> %s", disease.ID, oldName, disease.Name)
	c.JSON(http.StatusOK, gin.H{
		"message": "Chronic disease updated", 
		"data": disease,
	})
}

// ------------------------ DELETE ------------------------

// DELETE /chronic-diseases/:id
func Delete(c *gin.Context) {
	id := c.Param("id")
	log.Printf("🗑️ Delete chronic disease ID: %s", id)
	
	db := config.DB()

	var disease entity.ChronicDisease
	if err := db.First(&disease, id).Error; err != nil {
		log.Printf("❌ Record not found for delete, ID: %s, error: %v", id, err)
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	diseaseName := disease.Name
	if err := db.Delete(&disease).Error; err != nil {
		log.Printf("❌ Database error in Delete: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	log.Printf("✅ Deleted chronic disease ID: %d, Name: %s", disease.ID, diseaseName)
	c.JSON(http.StatusOK, gin.H{
		"message": "Chronic disease deleted", 
		"id": disease.ID,
		"name": diseaseName,
	})
}

// GET /healthstats/:healthstats_id/adjusted-water-intake
func CalculateAdjustedWaterIntake(c *gin.Context) {
	healthStatsID := c.Param("healthstats_id")
	log.Printf("🔵 Calculate adjusted water intake for HealthStats ID: %s", healthStatsID)

	db := config.DB()

	var healthStats entity.Healthstats
	if err := db.Preload("ChronicDiseases").First(&healthStats, healthStatsID).Error; err != nil {
		log.Printf("❌ HealthStats not found, ID: %s, error: %v", healthStatsID, err)
		c.JSON(http.StatusNotFound, gin.H{"error": "Health stats not found"})
		return
	}

	// ถ้าไม่มีโรคประจำตัว ให้ใช้ค่าพื้นฐาน
	if len(healthStats.ChronicDiseases) == 0 {
		baseIntake := healthStats.WeightKg * 30 / 1000 // ml to liters
		log.Printf("✅ No chronic diseases, using general calculation: %.2f - %.2f liters", baseIntake, baseIntake+0.5)
		c.JSON(http.StatusOK, gin.H{
			"min_intake_liters": baseIntake,
			"max_intake_liters": baseIntake + 0.5,
			"notes":             "Based on general calculation.",
		})
		return
	}

	var totalMinIntake float64
	var totalMaxIntake float64
	var notes []string

	for _, disease := range healthStats.ChronicDiseases {
		var waterIntake entity.DiseaseWaterIntake
		if err := db.Where("chronic_disease_id = ?", disease.ID).First(&waterIntake).Error; err == nil {
			if waterIntake.MinIntakeLiters > totalMinIntake {
				totalMinIntake = waterIntake.MinIntakeLiters
			}
			// แก้ไข: ต้องเช็ค totalMaxIntake != 0 แยกกัน เพื่อให้ทำงานถูกต้องในรอบแรก
			if totalMaxIntake == 0 || (waterIntake.MaxIntakeLiters != 0 && waterIntake.MaxIntakeLiters < totalMaxIntake) {
				totalMaxIntake = waterIntake.MaxIntakeLiters
			}
			if waterIntake.Notes != "" {
				notes = append(notes, disease.Name+": "+waterIntake.Notes)
			}
		}
	}

	if totalMinIntake == 0 && totalMaxIntake == 0 {
		baseIntake := healthStats.WeightKg * 30 / 1000
		log.Printf("⚠️ No water intake data for chronic diseases, using general calculation: %.2f - %.2f liters", baseIntake, baseIntake+0.5)
		c.JSON(http.StatusOK, gin.H{
			"min_intake_liters": baseIntake,
			"max_intake_liters": baseIntake + 0.5,
			"notes":             "No specific water intake data for the user's chronic diseases. Using general calculation.",
		})
		return
	}

	// ✅✅✅ FIX: เพิ่ม Logic ตรวจสอบความขัดแย้ง ✅✅✅
	if totalMinIntake > 0 && totalMaxIntake > 0 && totalMinIntake > totalMaxIntake {
		log.Printf("⚠️ Conflicting water intake advice for HealthStats ID: %s. Min (%.2f) > Max (%.2f)", healthStatsID, totalMinIntake, totalMaxIntake)
		
		// สร้าง Note พิเศษเพื่อแจ้งผู้ใช้
		conflictingNote := "คำแนะนำการดื่มน้ำสำหรับโรคประจำตัวของคุณมีความขัดแย้งกัน กรุณาปรึกษาแพทย์เพื่อรับคำแนะนำที่ถูกต้องและปลอดภัย"
		
		c.JSON(http.StatusOK, gin.H{
			"min_intake_liters": 0, // คืนค่า 0 เพื่อให้ Frontend รู้ว่ามีปัญหา
			"max_intake_liters": 0,
			"notes":             append([]string{conflictingNote}, notes... ), // ใส่ note พิเศษไว้บนสุด
		})
		return
	}
	// ✅✅✅ สิ้นสุดส่วนที่แก้ไข ✅✅✅


	log.Printf("✅ Calculated adjusted water intake: %.2f - %.2f liters", totalMinIntake, totalMaxIntake)
	c.JSON(http.StatusOK, gin.H{
		"min_intake_liters": totalMinIntake,
		"max_intake_liters": totalMaxIntake,
		"notes":             notes,
	})
}