package healthstatslog

import (
	"net/http"
	"time"
	"errors"
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"gorm.io/gorm"
)

type HealthstatsLogPayload struct {
    HealthstatsID   uint    `json:"healthstats_id"`
    Age             uint    `json:"age"`
    Bmi             float64 `json:"bmi"`
    WeightKg        float64 `json:"weight"`
    HeightCm        float64 `json:"height"`
    BodyFatPercent  uint    `json:"body_fat"`
    SystolicBP      uint    `json:"systolic"`
    DiastolicBP     uint    `json:"diastolic"`
    DateRecorded    string  `json:"date_recorded"` // ต้อง parse ทีหลัง
    UserID          uint    `json:"user_id"`
    GenderID        uint    `json:"gender_id"`
}

// GET /healthstats/logs
func GetAllLogs(c *gin.Context) {
	var logs []entity.HealthstatsLog
	db := config.DB()

	if result := db.Find(&logs); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, logs)
}

// GET /healthstats/logs/:id
func GetLog(c *gin.Context) {
	id := c.Param("id")
	var log entity.HealthstatsLog
	db := config.DB()

	if result := db.First(&log, id); result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "HealthstatsLog not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, log)
}

// GET /healthstats/logs/user/:id
func GetLogsByUserID(c *gin.Context) {
	userID := c.Param("id")
	var logs []entity.HealthstatsLog
	db := config.DB()

	if result := db.Where("user_id = ?", userID).Order("date_recorded desc").Find(&logs); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	if len(logs) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"message": "No logs found for this user"})
		return
	}

	c.JSON(http.StatusOK, logs)
}

// GET /healthstats/logs/latest/user/:id
func GetLatestLogByUserID(c *gin.Context) {
	userID := c.Param("id")
	var log entity.HealthstatsLog
	db := config.DB()

	if result := db.Where("user_id = ?", userID).Order("date_recorded desc").First(&log); result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusOK, nil)
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, log)
}

// POST /healthstats/logs
// func CreateLog(c *gin.Context) {
// 	var payload entity.HealthstatsLog

// 	if err := c.ShouldBindJSON(&payload); err != nil {
// 		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
// 		return
// 	}

// 	// Optional: ensure DateRecorded is set
// 	if payload.DateRecorded.IsZero() {
// 		payload.DateRecorded = time.Now()
// 	}

// 	db := config.DB()
// 	if err := db.Create(&payload).Error; err != nil {
// 		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
// 		return
// 	}

// 	c.JSON(http.StatusCreated, gin.H{"message": "Healthstats log created", "data": payload})
// }

func CreateLog(c *gin.Context) {
    var payload HealthstatsLogPayload

    if err := c.ShouldBindJSON(&payload); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
        return
    }

    parsedDate, err := time.Parse("02-01-2006", payload.DateRecorded)
    if err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid date format. Use DD-MM-YYYY"})
        return
    }

    log := entity.HealthstatsLog{
        HealthstatsID:  payload.HealthstatsID,
        Age:            payload.Age,
        Bmi:            payload.Bmi,
        WeightKg:       payload.WeightKg,
        HeightCm:       payload.HeightCm,
        BodyFatPercent: payload.BodyFatPercent,
        SystolicBP:     payload.SystolicBP,
        DiastolicBP:    payload.DiastolicBP,
        DateRecorded:   parsedDate,
        UserID:         payload.UserID,
        GenderID:       payload.GenderID,
    }

    db := config.DB()
    if err := db.Create(&log).Error; err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusCreated, gin.H{"message": "HealthstatsLog created", "data": log})
}


// GET /healthstats/logs/monthly/user/:id
// func GetMonthlyReportByUserID(c *gin.Context) {
// 	userID := c.Param("id")
// 	db := config.DB()

// 	type MonthlyReport struct {
// 		Year           int     `json:"year"`
// 		Month          int     `json:"month"`
// 		AvgWeight      float64 `json:"avg_weight"`
// 		AvgBMI         float64 `json:"avg_bmi"`
// 		AvgBodyFat     float64 `json:"avg_body_fat"`
// 		AvgSystolicBP  float64 `json:"avg_systolic"`
// 		AvgDiastolicBP float64 `json:"avg_diastolic"`
// 		CountEntries   int64   `json:"entries"`
// 	}

// 	var reports []MonthlyReport

// 	// Group logs by year and month
// 	if err := db.Model(&entity.HealthstatsLog{}).
// 		Select(`EXTRACT(YEAR FROM date_recorded) as year,
//                 EXTRACT(MONTH FROM date_recorded) as month,
//                 AVG(weight_kg) as avg_weight,
//                 AVG(bmi) as avg_bmi,
//                 AVG(body_fat_percent) as avg_body_fat,
//                 AVG(systolic_bp) as avg_systolic,
//                 AVG(diastolic_bp) as avg_diastolic,
//                 COUNT(*) as entries`).
// 		Where("user_id = ?", userID).
// 		Group("year, month").
// 		Order("year desc, month desc").
// 		Scan(&reports).Error; err != nil {

// 		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
// 		return
// 	}

// 	if len(reports) == 0 {
// 		c.JSON(http.StatusNotFound, gin.H{"message": "No monthly report found for this user"})
// 		return
// 	}

// 	// Compute month-over-month change
// 	type MonthlyWithChange struct {
// 		Year           int     `json:"year"`
// 		Month          int     `json:"month"`
// 		AvgWeight      float64 `json:"avg_weight"`
// 		WeightChange   float64 `json:"weight_change"`
// 		AvgBMI         float64 `json:"avg_bmi"`
// 		BMIChange      float64 `json:"bmi_change"`
// 		AvgBodyFat     float64 `json:"avg_body_fat"`
// 		BodyFatChange  float64 `json:"body_fat_change"`
// 		AvgSystolicBP  float64 `json:"avg_systolic"`
// 		SystolicChange float64 `json:"systolic_change"`
// 		AvgDiastolicBP float64 `json:"avg_diastolic"`
// 		DiastolicChange float64 `json:"diastolic_change"`
// 		CountEntries   int64   `json:"entries"`
// 	}

// 	var withChange []MonthlyWithChange

// 	for i, r := range reports {
// 		change := MonthlyWithChange{
// 			Year:           r.Year,
// 			Month:          r.Month,
// 			AvgWeight:      r.AvgWeight,
// 			AvgBMI:         r.AvgBMI,
// 			AvgBodyFat:     r.AvgBodyFat,
// 			AvgSystolicBP:  r.AvgSystolicBP,
// 			AvgDiastolicBP: r.AvgDiastolicBP,
// 			CountEntries:   r.CountEntries,
// 		}
// 		// Compare with next (older) month
// 		if i+1 < len(reports) {
// 			prev := reports[i+1]
// 			change.WeightChange = r.AvgWeight - prev.AvgWeight
// 			change.BMIChange = r.AvgBMI - prev.AvgBMI
// 			change.BodyFatChange = r.AvgBodyFat - prev.AvgBodyFat
// 			change.SystolicChange = r.AvgSystolicBP - prev.AvgSystolicBP
// 			change.DiastolicChange = r.AvgDiastolicBP - prev.AvgDiastolicBP
// 		}
// 		withChange = append(withChange, change)
// 	}

// 	c.JSON(http.StatusOK, withChange)
// }

// GET /healthstats/logs/monthly/user/:id
func GetMonthlyReportByUserID(c *gin.Context) {
	userID := c.Param("id")
	db := config.DB()

	type MonthlyHealthReport struct {
		Year           int     `json:"year"`
		Month          int     `json:"month"`
		MonthName      string  `json:"month_name"`
		AvgWeight      float64 `json:"avg_weight"`
		WeightChange   float64 `json:"weight_change"`
		AvgBMI         float64 `json:"avg_bmi"`
		BMIChange      float64 `json:"bmi_change"`
		AvgBodyFat     float64 `json:"avg_body_fat"`
		BodyFatChange  float64 `json:"body_fat_change"`
		AvgSystolicBP  float64 `json:"avg_systolic"`
		SystolicChange float64 `json:"systolic_change"`
		AvgDiastolicBP float64 `json:"avg_diastolic"`
		DiastolicChange float64 `json:"diastolic_change"`
		MaxWeight      float64 `json:"max_weight"`
		MinWeight      float64 `json:"min_weight"`
		MaxBMI         float64 `json:"max_bmi"`
		MinBMI         float64 `json:"min_bmi"`
		CountEntries   int64   `json:"entries"`
		FirstEntry     string  `json:"first_entry_date"`
		LastEntry      string  `json:"last_entry_date"`
	}

	var rawReports []struct {
		Year           int     `json:"year"`
		Month          int     `json:"month"`
		AvgWeight      float64 `json:"avg_weight"`
		AvgBMI         float64 `json:"avg_bmi"`
		AvgBodyFat     float64 `json:"avg_body_fat"`
		AvgSystolicBP  float64 `json:"avg_systolic"`
		AvgDiastolicBP float64 `json:"avg_diastolic"`
		MaxWeight      float64 `json:"max_weight"`
		MinWeight      float64 `json:"min_weight"`
		MaxBMI         float64 `json:"max_bmi"`
		MinBMI         float64 `json:"min_bmi"`
		CountEntries   int64   `json:"entries"`
		FirstEntry     string  `json:"first_entry"`
		LastEntry      string  `json:"last_entry"`
	}

	// Enhanced query with min/max values and entry dates
	if err := db.Model(&entity.HealthstatsLog{}).
		Select(`EXTRACT(YEAR FROM date_recorded) as year,
                EXTRACT(MONTH FROM date_recorded) as month,
                AVG(weight_kg) as avg_weight,
                AVG(bmi) as avg_bmi,
                AVG(body_fat_percent) as avg_body_fat,
                AVG(systolic_bp) as avg_systolic,
                AVG(diastolic_bp) as avg_diastolic,
                MAX(weight_kg) as max_weight,
                MIN(weight_kg) as min_weight,
                MAX(bmi) as max_bmi,
                MIN(bmi) as min_bmi,
                COUNT(*) as entries,
                MIN(date_recorded) as first_entry,
                MAX(date_recorded) as last_entry`).
		Where("user_id = ?", userID).
		Group("year, month").
		Order("year desc, month desc").
		Scan(&rawReports).Error; err != nil {

		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if len(rawReports) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"message": "No monthly health reports found for this user"})
		return
	}

	// Month names mapping
	monthNames := map[int]string{
		1: "January", 2: "February", 3: "March", 4: "April",
		5: "May", 6: "June", 7: "July", 8: "August",
		9: "September", 10: "October", 11: "November", 12: "December",
	}

	// Convert to enhanced reports with month-over-month changes
	var monthlyReports []MonthlyHealthReport

	for i, report := range rawReports {
		monthlyReport := MonthlyHealthReport{
			Year:           report.Year,
			Month:          report.Month,
			MonthName:      monthNames[report.Month],
			AvgWeight:      report.AvgWeight,
			AvgBMI:         report.AvgBMI,
			AvgBodyFat:     report.AvgBodyFat,
			AvgSystolicBP:  report.AvgSystolicBP,
			AvgDiastolicBP: report.AvgDiastolicBP,
			MaxWeight:      report.MaxWeight,
			MinWeight:      report.MinWeight,
			MaxBMI:         report.MaxBMI,
			MinBMI:         report.MinBMI,
			CountEntries:   report.CountEntries,
			FirstEntry:     report.FirstEntry,
			LastEntry:      report.LastEntry,
		}

		// Calculate month-over-month changes (compare with previous month)
		if i+1 < len(rawReports) {
			prevReport := rawReports[i+1]
			monthlyReport.WeightChange = report.AvgWeight - prevReport.AvgWeight
			monthlyReport.BMIChange = report.AvgBMI - prevReport.AvgBMI
			monthlyReport.BodyFatChange = report.AvgBodyFat - prevReport.AvgBodyFat
			monthlyReport.SystolicChange = report.AvgSystolicBP - prevReport.AvgSystolicBP
			monthlyReport.DiastolicChange = report.AvgDiastolicBP - prevReport.AvgDiastolicBP
		}

		monthlyReports = append(monthlyReports, monthlyReport)
	}

	// Response with summary
	response := gin.H{
		"user_id": userID,
		"total_months": len(monthlyReports),
		"reports": monthlyReports,
		"summary": gin.H{
			"earliest_record": rawReports[len(rawReports)-1].FirstEntry,
			"latest_record": rawReports[0].LastEntry,
			"total_entries": func() int64 {
				var total int64
				for _, r := range rawReports {
					total += r.CountEntries
				}
				return total
			}(),
		},
	}

	c.JSON(http.StatusOK, response)
}

func GetMonthlyReportByUserIDManus(c *gin.Context) {
	userID := c.Param("id")
	db := config.DB()

	var allLogs []entity.HealthstatsLog
	if err := db.Where("user_id = ?", userID).Order("date_recorded desc").Find(&allLogs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch health logs: " + err.Error( )})
		return
	}

	if len(allLogs) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"message": "No health logs found for this user"} )
		return
	}

	type MonthlyHealthReport struct {
		Year            int                       `json:"year"`
		Month           int                       `json:"month"`
		MonthName       string                    `json:"month_name"`
		AvgWeight       float64                   `json:"avg_weight"`
		WeightChange    float64                   `json:"weight_change"`
		AvgBMI          float64                   `json:"avg_bmi"`
		BMIChange       float64                   `json:"bmi_change"`
		AvgBodyFat      float64                   `json:"avg_body_fat"`
		BodyFatChange   float64                   `json:"body_fat_change"`
		AvgSystolicBP   float64                   `json:"avg_systolic"`
		SystolicChange  float64                   `json:"systolic_change"`
		AvgDiastolicBP  float64                   `json:"avg_diastolic"`
		DiastolicChange float64                   `json:"diastolic_change"`
		MaxWeight       float64                   `json:"max_weight"`
		MinWeight       float64                   `json:"min_weight"`
		MaxBMI          float64                   `json:"max_bmi"`
		MinBMI          float64                   `json:"min_bmi"`
		Entries         int64                     `json:"entries"` // <-- เปลี่ยนชื่อ field นี้
		FirstEntry      string                    `json:"first_entry_date"`
		LastEntry       string                    `json:"last_entry_date"`
		RawData         []entity.HealthstatsLog   `json:"raw_data"`
	}

	type MonthlySummary struct {
		Year           int     `json:"year"`
		Month          int     `json:"month"`
		AvgWeight      float64 `json:"avg_weight"`
		AvgBMI         float64 `json:"avg_bmi"`
		AvgBodyFat     float64 `json:"avg_body_fat"`
		AvgSystolic    float64 `gorm:"column:avg_systolic"`   // <-- **แก้ไข** จาก AvgSystolicBP
		AvgDiastolic   float64 `gorm:"column:avg_diastolic"`  // <-- **แก้ไข** จาก AvgDiastolicBP
		MaxWeight      float64 `json:"max_weight"`
		MinWeight      float64 `json:"min_weight"`
		MaxBMI         float64 `json:"max_bmi"`
		MinBMI         float64 `json:"min_bmi"`
		// vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv
		Entries        int64   `json:"-"` // <-- **แก้ไขตรงนี้** เปลี่ยนชื่อเป็น Entries และใช้ json:"-" เพื่อไม่ให้มันสับสนตอนแปลง JSON
		// ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
		FirstEntry     string  `json:"first_entry"`
		LastEntry      string  `json:"last_entry"`
	}

	var monthlySummaries []MonthlySummary
	if err := db.Model(&entity.HealthstatsLog{}).
		Select(`EXTRACT(YEAR FROM date_recorded) as year,
                EXTRACT(MONTH FROM date_recorded) as month,
                AVG(weight_kg) as avg_weight,
                AVG(bmi) as avg_bmi,
                AVG(body_fat_percent) as avg_body_fat,
                AVG(systolic_bp) as avg_systolic,
                AVG(diastolic_bp) as avg_diastolic,
                MAX(weight_kg) as max_weight,
                MIN(weight_kg) as min_weight,
                MAX(bmi) as max_bmi,
                MIN(bmi) as min_bmi,
                COUNT(*) as entries,
                MIN(date_recorded) as first_entry,
                MAX(date_recorded) as last_entry`).
		Where("user_id = ?", userID).
		Group("year, month").
		Order("year desc, month desc").
		Scan(&monthlySummaries).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate monthly summary: " + err.Error( )})
		return
	}

	logsByMonth := make(map[string][]entity.HealthstatsLog)
	for _, log := range allLogs {
		key := log.DateRecorded.Format("2006-1")
		logsByMonth[key] = append(logsByMonth[key], log)
	}

	monthNames := map[int]string{1: "January", 2: "February", 3: "March", 4: "April", 5: "May", 6: "June", 7: "July", 8: "August", 9: "September", 10: "October", 11: "November", 12: "December"}

	var finalReports []MonthlyHealthReport
	for i, summary := range monthlySummaries {
		reportKey := time.Date(summary.Year, time.Month(summary.Month), 1, 0, 0, 0, 0, time.UTC).Format("2006-1")

		monthlyReport := MonthlyHealthReport{
			Year:           summary.Year,
			Month:          summary.Month,
			MonthName:      monthNames[summary.Month],
			AvgWeight:      summary.AvgWeight,
			AvgBMI:         summary.AvgBMI,
			AvgBodyFat:     summary.AvgBodyFat,
			AvgSystolicBP:  summary.AvgSystolic,  // <-- ใช้ค่าจาก summary.AvgSystolic
			AvgDiastolicBP: summary.AvgDiastolic, // <-- ใช้ค่าจาก summary.AvgDiastolic
			MaxWeight:      summary.MaxWeight,
			MinWeight:      summary.MinWeight,
			MaxBMI:         summary.MaxBMI,
			MinBMI:         summary.MinBMI,
			Entries:        summary.Entries, // <-- ใช้ค่าจาก summary.Entries ที่ตอนนี้ถูกต้องแล้ว
			FirstEntry:     summary.FirstEntry,
			LastEntry:      summary.LastEntry,
			RawData:        logsByMonth[reportKey],
		}

		if i+1 < len(monthlySummaries) {
			prevSummary := monthlySummaries[i+1]
			monthlyReport.WeightChange = summary.AvgWeight - prevSummary.AvgWeight
			monthlyReport.BMIChange = summary.AvgBMI - prevSummary.AvgBMI
			monthlyReport.BodyFatChange = summary.AvgBodyFat - prevSummary.AvgBodyFat
			monthlyReport.SystolicChange = summary.AvgSystolic - prevSummary.AvgSystolic
			monthlyReport.DiastolicChange = summary.AvgDiastolic - prevSummary.AvgDiastolic
		}

		finalReports = append(finalReports, monthlyReport)
	}

	response := gin.H{
		"user_id":      userID,
		"total_months": len(finalReports),
		"reports":      finalReports,
		"summary": gin.H{
			"earliest_record": monthlySummaries[len(monthlySummaries)-1].FirstEntry,
			"latest_record":   monthlySummaries[0].LastEntry,
			"total_entries":   len(allLogs),
		},
	}

	c.JSON(http.StatusOK, response )
}
