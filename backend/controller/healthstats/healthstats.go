package healthstats

import (
	"net/http"
	"time"
    "errors"
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"gorm.io/gorm"
)


type FirstHealthstatsPayload struct {
	Age             uint   `json:"age"`
	BMI             float64   `json:"bmi"`
	WeightKg        float64   `json:"weight"`
	HeightCm        float64   `json:"height"`
	BodyFatPercent  uint   `json:"body_fat"`
	UserID          uint   `json:"user_id"`
	GenderID		uint   `json:"gender_id"`
	ChronicDiseases []string `json:"chronic_diseases"` // ✅

}
type HealthstatsPayload struct {
	Age             uint   `json:"age"`
	BMI             float64   `json:"bmi"`
	WeightKg        float64   `json:"weight"`
	HeightCm        float64   `json:"height"`
	BodyFatPercent  uint   `json:"body_fat"`
	SystolicBP      uint   `json:"systolic"`
	DiastolicBP     uint   `json:"diastolic"`
	DateRecorded    string `json:"date_recorded"` // "DD-MM-YYYY"
	UserID          uint   `json:"user_id"`
	GenderID		uint   `json:"gender_id"`
	ChronicDiseases []string `json:"chronic_diseases"` // ✅
}

type HealthstatsPayload2 struct {
	Age             uint   `json:"age"`
	BMI             float64   `json:"bmi"`
	WeightKg        float64   `json:"weight"`
	HeightCm        float64   `json:"height"`
	BodyFatPercent  uint   `json:"body_fat"`
	SystolicBP      uint   `json:"systolic"`
	DiastolicBP     uint   `json:"diastolic"`
	ChronicDiseases []string `json:"chronic_diseases"` // ✅
}
// GET /healthstats
func GetAll(c *gin.Context) {
	var stats []entity.Healthstats
	db := config.DB()

	if result := db.Preload("User").Preload("ChronicDiseases").Find(&stats); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, stats)
}

// GET /healthstats/:id
func Get(c *gin.Context) {
	id := c.Param("id")
	var stat entity.Healthstats
	db := config.DB()

	if result := db.Preload("User").Preload("ChronicDiseases").First(&stat, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, stat)
}

// POST /healthstats
func Create(c *gin.Context) {
	var payload HealthstatsPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	parsedDate, err := time.Parse("02-01-2006", payload.DateRecorded)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid date format. Use DD-MM-YYYY"})
		return
	}

	var diseases []entity.ChronicDisease
	for _, d := range payload.ChronicDiseases {
    	var disease entity.ChronicDisease
    	db := config.DB()
    	if err := db.Where("name = ?", d).First(&disease).Error; err != nil {
        	if errors.Is(err, gorm.ErrRecordNotFound) {
            	disease = entity.ChronicDisease{Name: d}
            	db.Create(&disease)
        	} else {
            	c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
            	return
        	}
    	}
    diseases = append(diseases, disease)
	}

	stat := entity.Healthstats{
    	Age:             payload.Age,
    	Bmi:             payload.BMI,
    	WeightKg:        payload.WeightKg,
    	HeightCm:        payload.HeightCm,
    	BodyFatPercent:  payload.BodyFatPercent,
    	SystolicBP:      payload.SystolicBP,
    	DiastolicBP:     payload.DiastolicBP,
    	DateRecorded:    parsedDate,
    	UserID:          payload.UserID,
    	GenderID:        payload.GenderID,
    	ChronicDiseases: diseases, // ✅ Many-to-Many
	}


	db := config.DB()
	if err := db.Create(&stat).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Healthstats record created", "data": stat})
}


// func Update(c *gin.Context) {
// 	id := c.Param("id")
// 	var payload HealthstatsPayload2

// 	if err := c.ShouldBindJSON(&payload); err != nil {
// 		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
// 		return
// 	}

// 	var stat entity.Healthstats
// 	db := config.DB()

// 	if err := db.First(&stat, id).Error; err != nil {
// 		c.JSON(http.StatusNotFound, gin.H{"error": "Healthstats record not found"})
// 		return
// 	}

// 	// Update fields
// 	stat.Age            = payload.Age
// 	stat.Bmi            = payload.BMI
// 	stat.WeightKg       = payload.WeightKg
// 	stat.HeightCm       = payload.HeightCm
// 	stat.BodyFatPercent = payload.BodyFatPercent
// 	stat.SystolicBP     = payload.SystolicBP
// 	stat.DiastolicBP    = payload.DiastolicBP

// 	// Update diseases
// 	var diseases []entity.ChronicDisease
// 		for _, d := range payload.ChronicDiseases {
//     		var disease entity.ChronicDisease
//     		db := config.DB()
//     		if err := db.Where("name = ?", d).First(&disease).Error; err != nil {
//         		if errors.Is(err, gorm.ErrRecordNotFound) {
//             		disease = entity.ChronicDisease{Name: d}
//             		db.Create(&disease)
//         		} else {
//             		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
//             	return
//         	}
//     	}
//     	diseases = append(diseases, disease)
// 	}

// 	// Replace associations
// 	if err := db.Model(&stat).Association("ChronicDiseases").Replace(diseases); err != nil {
//     	c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update chronic diseases"})
//     	return
// 	}
// 		c.JSON(http.StatusOK, gin.H{"message": "Healthstats updated", "data": stat})
// }

func Update(c *gin.Context) {
	id := c.Param("id")
	var payload HealthstatsPayload2

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"} )
		return
	}

	var stat entity.Healthstats
	db := config.DB()

	if err := db.First(&stat, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Healthstats record not found"} )
		return
	}

	// 1. Update the fields of the in-memory struct
	stat.Age = payload.Age
	// Note: The frontend sends 'bmi' but your payload doesn't seem to use it.
	// This might be intentional if BMI is calculated elsewhere.
	stat.WeightKg = payload.WeightKg
	stat.HeightCm = payload.HeightCm
	stat.BodyFatPercent = payload.BodyFatPercent
	stat.SystolicBP = payload.SystolicBP
	stat.DiastolicBP = payload.DiastolicBP

	// 2. !!! THIS IS THE MISSING STEP !!!
	// Save the updated fields back to the database.
	if err := db.Save(&stat).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save health stats"} )
		return
	}

	// 3. Handle the chronic diseases association
	var diseases []entity.ChronicDisease
	// The loop for finding/creating diseases was correct.
	for _, dName := range payload.ChronicDiseases {
		var disease entity.ChronicDisease
		// No need to call config.DB() again, you already have `db`.
		if err := db.Where("name = ?", dName).First(&disease).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				// If not found, create a new one.
				disease = entity.ChronicDisease{Name: dName}
				if err := db.Create(&disease).Error; err != nil {
					c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create new chronic disease"} )
					return
				}
			} else {
				// Handle other potential database errors during the lookup.
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Error looking up chronic disease"} )
				return
			}
		}
		diseases = append(diseases, disease)
	}

	// 4. Replace the old associations with the new list of diseases.
	if err := db.Model(&stat).Association("ChronicDiseases").Replace(&diseases); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update chronic diseases association"} )
		return
	}
    
    // 5. IMPORTANT: Reload the stat object with its associations to return the complete data.
    db.Preload("ChronicDiseases").First(&stat, id)

	// 6. Return the final, saved data.
	c.JSON(http.StatusOK, gin.H{"message": "Healthstats updated", "data": stat} )
}

// DELETE /healthstats/:id
func Delete(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var stat entity.Healthstats
	if err := db.First(&stat, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	if err := db.Delete(&stat).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete healthstats"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Healthstats record deleted"})
}

func GetByUserID(c *gin.Context) {
	userID := c.Param("id")
	var stats []entity.Healthstats
	db := config.DB()

	if result := db.Preload("User").Preload("ChronicDiseases").Where("user_id = ?", userID).Find(&stats); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	if len(stats) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"message": "No healthstats found for this user"})
		return
	}

	c.JSON(http.StatusOK, stats)
}

func GetLatestByUserID(c *gin.Context) {
	userID := c.Param("id")
	var stat entity.Healthstats
	db := config.DB()

	if result := db.Preload("User").Preload("ChronicDiseases").
		Where("user_id = ?", userID).
		Order("date_recorded desc").
		First(&stat); result.Error != nil {
		
		// ✅ Return null instead of 404
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusOK, nil)
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, stat)
}

func GetAllHealthTips(c *gin.Context) {
	var healthTips []entity.HealthTip
	db := config.DB()

	if result := db.Find(&healthTips); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": healthTips})
}


// ------------------------ GET diseases by Healthstats ID ------------------------
func GetChronicDiseasesByHealthstatsID(c *gin.Context) {
	healthstatsID := c.Param("id")
	var stat entity.Healthstats

	db := config.DB()
	if err := db.Preload("ChronicDiseases").First(&stat, healthstatsID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusOK, []entity.ChronicDisease{}) // return empty array if not found
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, stat.ChronicDiseases)
}

// ------------------------ ADD diseases to Healthstats ------------------------
type AddChronicDiseasesPayload struct {
	Diseases []string `json:"diseases"`
}

func AddChronicDiseasesToHealthstats(c *gin.Context) {
	healthstatsID := c.Param("id")
	var payload AddChronicDiseasesPayload

	if err := c.ShouldBindJSON(&payload); err != nil || len(payload.Diseases) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	db := config.DB()
	var stat entity.Healthstats
	if err := db.First(&stat, healthstatsID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Healthstats record not found"})
		return
	}

	var diseases []entity.ChronicDisease
	for _, name := range payload.Diseases {
		var disease entity.ChronicDisease
		if err := db.Where("name = ?", name).First(&disease).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				disease = entity.ChronicDisease{Name: name}
				db.Create(&disease)
			} else {
				c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
				return
			}
		}
		diseases = append(diseases, disease)
	}

	if err := db.Model(&stat).Association("ChronicDiseases").Append(diseases); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to add diseases"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Diseases added", "data": diseases})
}

// ------------------------ REMOVE diseases from Healthstats ------------------------
func RemoveChronicDiseasesFromHealthstats(c *gin.Context) {
	healthstatsID := c.Param("id")
	var payload AddChronicDiseasesPayload

	if err := c.ShouldBindJSON(&payload); err != nil || len(payload.Diseases) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	db := config.DB()
	var stat entity.Healthstats
	if err := db.First(&stat, healthstatsID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Healthstats record not found"})
		return
	}

	var diseases []entity.ChronicDisease
	for _, name := range payload.Diseases {
		var disease entity.ChronicDisease
		if err := db.Where("name = ?", name).First(&disease).Error; err == nil {
			diseases = append(diseases, disease)
		}
	}

	if err := db.Model(&stat).Association("ChronicDiseases").Delete(diseases); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to remove diseases"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Diseases removed", "data": diseases})
}

// ------------------------ REPLACE diseases of Healthstats ------------------------
func ReplaceChronicDiseasesOfHealthstats(c *gin.Context) {
	healthstatsID := c.Param("id")
	var payload AddChronicDiseasesPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	db := config.DB()
	var stat entity.Healthstats
	if err := db.First(&stat, healthstatsID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Healthstats record not found"})
		return
	}

	var diseases []entity.ChronicDisease
	for _, name := range payload.Diseases {
		var disease entity.ChronicDisease
		if err := db.Where("name = ?", name).First(&disease).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				disease = entity.ChronicDisease{Name: name}
				db.Create(&disease)
			} else {
				c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
				return
			}
		}
		diseases = append(diseases, disease)
	}

	if err := db.Model(&stat).Association("ChronicDiseases").Replace(diseases); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to replace diseases"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Diseases replaced", "data": diseases})
}