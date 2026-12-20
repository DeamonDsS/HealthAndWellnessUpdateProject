package healthstats

import (
	"errors"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/utils/access"
	"github.com/healthy/utils/authctx"
	"github.com/healthy/utils/vitals"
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

// GET /healthstats (admin เท่านั้นที่ route)
func GetAll(c *gin.Context) {
	var stats []entity.Healthstats
	if err := config.DB().Preload("User", access.PublicUser).Preload("ChronicDiseases").Find(&stats).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, stats)
}

func Get(c *gin.Context) {
	stat, ok := loadAuthorizedStat(c, config.DB(), "ChronicDiseases")
	if !ok {
		return
	}
	c.JSON(http.StatusOK, stat)
}

// POST /healthstats
func Create(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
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
	if msg := vitals.Validate(payload.Age, payload.WeightKg, payload.HeightCm,
		payload.BodyFatPercent, payload.SystolicBP, payload.DiastolicBP); msg != "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": msg})
		return
	}

	db := config.DB()
	diseases, err := resolveDiseases(db, payload.ChronicDiseases)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	// user_id มาจาก token เท่านั้น และ server คำนวณ BMI เอง ไม่เชื่อค่าจาก client
	stat := entity.Healthstats{
		Age:             payload.Age,
		Bmi:             vitals.BMI(payload.WeightKg, payload.HeightCm),
		WeightKg:        payload.WeightKg,
		HeightCm:        payload.HeightCm,
		BodyFatPercent:  payload.BodyFatPercent,
		SystolicBP:      payload.SystolicBP,
		DiastolicBP:     payload.DiastolicBP,
		DateRecorded:    parsedDate,
		UserID:          userID,
		GenderID:        payload.GenderID,
		ChronicDiseases: diseases,
	}
	if err := db.Create(&stat).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Healthstats record created", "data": stat})
}

func Update(c *gin.Context) {
	var payload HealthstatsPayload2
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}
	db := config.DB()
	stat, ok := loadAuthorizedStat(c, db)
	if !ok {
		return
	}
	if msg := vitals.Validate(payload.Age, payload.WeightKg, payload.HeightCm,
		payload.BodyFatPercent, payload.SystolicBP, payload.DiastolicBP); msg != "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": msg})
		return
	}
	diseases, err := resolveDiseases(db, payload.ChronicDiseases)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	err = db.Transaction(func(tx *gorm.DB) error {
		stat.Age = payload.Age
		stat.WeightKg = payload.WeightKg
		stat.HeightCm = payload.HeightCm
		stat.Bmi = vitals.BMI(payload.WeightKg, payload.HeightCm)
		stat.BodyFatPercent = payload.BodyFatPercent
		stat.SystolicBP = payload.SystolicBP
		stat.DiastolicBP = payload.DiastolicBP
		if err := tx.Save(&stat).Error; err != nil {
			return err
		}
		return tx.Model(&stat).Association("ChronicDiseases").Replace(&diseases)
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save health stats"})
		return
	}

	db.Preload("ChronicDiseases").First(&stat, stat.ID)
	c.JSON(http.StatusOK, gin.H{"message": "Healthstats updated", "data": stat})
}

// DELETE /healthstats/:id
func Delete(c *gin.Context) {
	db := config.DB()
	stat, ok := loadAuthorizedStat(c, db)
	if !ok {
		return
	}
	if err := db.Delete(&stat).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete healthstats"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Healthstats record deleted"})
}

func GetByUserID(c *gin.Context) {
	if _, ok := access.RequireUserParam(c, "id"); !ok {
		return
	}
	userID := c.Param("id")
	var stats []entity.Healthstats
	if err := config.DB().Preload("ChronicDiseases").Where("user_id = ?", userID).Find(&stats).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	if len(stats) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"message": "No healthstats found for this user"})
		return
	}
	c.JSON(http.StatusOK, stats)
}

func GetLatestByUserID(c *gin.Context) {
	if _, ok := access.RequireUserParam(c, "id"); !ok {
		return
	}
	userID := c.Param("id")
	var stat entity.Healthstats
	err := config.DB().Preload("ChronicDiseases").
		Where("user_id = ?", userID).
		Order("date_recorded desc").
		First(&stat).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusOK, nil)
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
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

func GetChronicDiseasesByHealthstatsID(c *gin.Context) {
	healthstatsID, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var stat entity.Healthstats
	db := config.DB()
	if err := db.Preload("ChronicDiseases").First(&stat, healthstatsID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusOK, []entity.ChronicDisease{})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if !access.CanAccessUser(c, stat.UserID) {
		return
	}
	c.JSON(http.StatusOK, stat.ChronicDiseases)
}

type AddChronicDiseasesPayload struct {
	Diseases []string `json:"diseases"`
}

var errInvalidDiseaseNames = errors.New("invalid disease names")

func AddChronicDiseasesToHealthstats(c *gin.Context) {
	var payload AddChronicDiseasesPayload
	if err := c.ShouldBindJSON(&payload); err != nil || len(payload.Diseases) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}
	db := config.DB()
	stat, ok := loadAuthorizedStat(c, db)
	if !ok {
		return
	}
	diseases, err := resolveDiseases(db, payload.Diseases)
	if err != nil {
		if errors.Is(err, errInvalidDiseaseNames) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid disease names"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	if err := db.Model(&stat).Association("ChronicDiseases").Append(diseases); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to add diseases"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Diseases added", "data": diseases})
}

func RemoveChronicDiseasesFromHealthstats(c *gin.Context) {
	var payload AddChronicDiseasesPayload

	if err := c.ShouldBindJSON(&payload); err != nil || len(payload.Diseases) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	db := config.DB()
	stat, ok := loadAuthorizedStat(c, db)
	if !ok {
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

func ReplaceChronicDiseasesOfHealthstats(c *gin.Context) {
	var payload AddChronicDiseasesPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}
	db := config.DB()
	stat, ok := loadAuthorizedStat(c, db)
	if !ok {
		return
	}
	diseases, err := resolveDiseases(db, payload.Diseases)
	if err != nil {
		if errors.Is(err, errInvalidDiseaseNames) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid disease names"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	if err := db.Model(&stat).Association("ChronicDiseases").Replace(diseases); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to replace diseases"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Diseases replaced", "data": diseases})
}

const (
	maxDiseaseNameRunes = 100
	maxDiseasesPerCall  = 20
)

// normalizeDiseaseNames trim, ตัดค่าว่าง/ซ้ำ, จำกัดความยาวและจำนวน
func normalizeDiseaseNames(names []string) ([]string, bool) {
	if len(names) > maxDiseasesPerCall {
		return nil, false
	}
	seen := map[string]bool{}
	out := make([]string, 0, len(names))
	for _, n := range names {
		n = strings.TrimSpace(n)
		if n == "" || utf8.RuneCountInString(n) > maxDiseaseNameRunes {
			return nil, false
		}
		if !seen[n] {
			seen[n] = true
			out = append(out, n)
		}
	}
	return out, true
}

// resolveDiseases หาโรคจากชื่อ ถ้าไม่มีสร้างใหม่ (พฤติกรรมเดิม แต่ชื่อผ่าน normalize แล้ว)
func resolveDiseases(db *gorm.DB, names []string) ([]entity.ChronicDisease, error) {
	clean, ok := normalizeDiseaseNames(names)
	if !ok {
		return nil, errInvalidDiseaseNames
	}
	var diseases []entity.ChronicDisease
	for _, name := range clean {
		var d entity.ChronicDisease
		err := db.Where("name = ?", name).First(&d).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			d = entity.ChronicDisease{Name: name}
			err = db.Create(&d).Error
		}
		if err != nil {
			return nil, err
		}
		diseases = append(diseases, d)
	}
	return diseases, nil
}

// loadAuthorizedStat โหลด healthstats ตาม :id แล้วตรวจว่าเป็นของผู้เรียกหรือ admin
func loadAuthorizedStat(c *gin.Context, db *gorm.DB, preloads ...string) (entity.Healthstats, bool) {
	var stat entity.Healthstats
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return stat, false
	}
	q := db
	for _, p := range preloads {
		q = q.Preload(p)
	}
	if err := q.First(&stat, id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Healthstats record not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		}
		return stat, false
	}
	if !access.CanAccessUser(c, stat.UserID) {
		return stat, false
	}
	return stat, true
}