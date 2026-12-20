package waterintakes

import (
	"errors"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/controller/waterbehavior"
	"github.com/healthy/entity"
	"github.com/healthy/services/water"
	"github.com/healthy/services/points"
	"github.com/healthy/utils/timeutil"
	"github.com/healthy/utils/authctx"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const (
	timeLayout         = "02-01-2006 15:04"
	dateLayout         = "2006-01-02"
	minPerEntryML      = 10
	maxPerEntryML      = 2000
	maxPerDayML        = 6000 // เพดานความปลอดภัย ดื่มมากเกินไปเป็นอันตราย
	maxBackdateDays    = 2
	streakLookbackDays = 365
)

var (
	errDailyLimit = errors.New("daily limit exceeded")
	errTimeRange  = errors.New("time_logged out of range")
)

type WaterintakePayload struct {
	Amount     uint   `json:"amount"`
	TimeLogged string `json:"time_logged"` // "DD-MM-YYYY HH:MM" (เวลาไทย)
	DailylogID uint   `json:"dailylog_id"`
}

type SWaterintakePayload struct {
	UserID     uint   `json:"user_id"` // legacy: ไม่ใช้แล้ว ใช้ user จาก token
	Amount     uint   `json:"amount"`
	TimeLogged string `json:"time_logged"`
}

type WaterintakeResponse struct {
	ID           uint      `json:"id"`
	Amount       uint      `json:"amount"`
	TimeLogged   time.Time `json:"time_logged"`
	DailyLogID   uint      `json:"dailylog_id"`
	DailyLogDate string    `json:"dailylog_date"`
	UserID       uint      `json:"user_id"`
}

// ---------- helpers ----------

func currentUserID(c *gin.Context) (uint, bool) {
	v, ok := c.Get("userID")
	if !ok {
		return 0, false
	}
	id, ok := v.(uint)
	return id, ok
}

func validAmount(a uint) bool { return a >= minPerEntryML && a <= maxPerEntryML }

func remaining(goal, total int) int {
	if total >= goal {
		return 0
	}
	return goal - total
}

// ว่าง = ตอนนี้ / ไม่ว่างต้องไม่อยู่ในอนาคต และย้อนหลังได้ไม่เกิน maxBackdateDays วัน
func parseLoggedTime(s string) (time.Time, error) {
	if s == "" {
		return time.Now(), nil
	}
	t, err := time.ParseInLocation(timeLayout, s, timeutil.BKK)
	if err != nil {
		return t, err
	}
	earliest := timeutil.Today().AddDate(0, 0, -maxBackdateDays)
	if t.After(time.Now().Add(5*time.Minute)) || t.Before(earliest) {
		return t, errTimeRange
	}
	return t, nil
}

func getOrCreateDailylog(db *gorm.DB, userID uint, day time.Time) (entity.Dailylog, error) {
	// ส่งเป็น UTC เที่ยงคืนของ "วันที่" นั้น เพื่อให้คอลัมน์ type:date ได้วันที่ตรงเสมอ
	dateOnly := time.Date(day.Year(), day.Month(), day.Day(), 0, 0, 0, 0, time.UTC)

	var dl entity.Dailylog
	if err := db.Omit(clause.Associations).
		Clauses(clause.OnConflict{DoNothing: true}). // unique(user_id, date) กันซ้ำแม้กดพร้อมกัน
		Create(&entity.Dailylog{UserID: userID, Date: dateOnly}).Error; err != nil {
		return dl, err
	}
	err := db.Where("user_id = ? AND date = ?", userID, day.Format(dateLayout)).First(&dl).Error
	return dl, err
}

func sumForLog(tx *gorm.DB, dailylogID, excludeID uint) (int, error) {
	var total int64
	q := tx.Model(&entity.Waterintake{}).Where("dailylog_id = ?", dailylogID)
	if excludeID != 0 {
		q = q.Where("id <> ?", excludeID)
	}
	if err := q.Select("COALESCE(SUM(amount), 0)").Scan(&total).Error; err != nil {
		return 0, err
	}
	return int(total), nil
}

func insertWithCap(db *gorm.DB, userID, dailylogID, amount uint, loggedAt time.Time, goal int) (rec entity.Waterintake, before, after int, awarded bool, err error) {
	err = db.Transaction(func(tx *gorm.DB) error {
		var dl entity.Dailylog
		if e := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&dl, dailylogID).Error; e != nil {
			return e
		}
		b, e := sumForLog(tx, dailylogID, 0)
		if e != nil {
			return e
		}
		before, after = b, b+int(amount)
		if after > maxPerDayML {
			return errDailyLimit
		}
		rec = entity.Waterintake{Amount: amount, TimeLogged: loggedAt, DailylogID: dailylogID}
		if e := tx.Omit(clause.Associations).Create(&rec).Error; e != nil {
			return e
		}

		// ข้ามเส้นเป้าวันนี้เป็นครั้งแรก -> ให้แต้ม (ref = วันที่ กันให้ซ้ำในวันเดียวกัน)
		if goal > 0 && before < goal && after >= goal {
			day := timeutil.DateOf(loggedAt).Format(dateLayout)
			ok, e := points.AwardPoints(tx, userID, points.WaterGoalPoints, points.SourceWaterGoal, day)
			if e != nil {
				return e
			}
			awarded = ok
		}
		return nil
	})
	return
}

func respondErr(c *gin.Context, err error) {
	switch {
	case errors.Is(err, errDailyLimit):
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "daily limit exceeded", "max_per_day_ml": maxPerDayML})
	case errors.Is(err, gorm.ErrRecordNotFound):
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
	default:
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
	}
}

// น้ำรวมรายวัน key "2006-01-02" ด้วย query เดียว (ไม่ N+1)
func dailyTotals(db *gorm.DB, userID uint, from, to time.Time) (map[string]int, error) {
	var rows []struct {
		LogDate time.Time
		Total   int64
	}
	err := db.Table("waterintakes AS w").
		Select("d.date AS log_date, COALESCE(SUM(w.amount), 0) AS total").
		Joins("JOIN dailylogs d ON d.id = w.dailylog_id").
		Where("d.user_id = ? AND d.date BETWEEN ? AND ? AND w.deleted_at IS NULL AND d.deleted_at IS NULL",
			userID, from.Format(dateLayout), to.Format(dateLayout)).
		Group("d.date").Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	totals := make(map[string]int, len(rows))
	for _, r := range rows {
		totals[r.LogDate.Format(dateLayout)] = int(r.Total)
	}
	return totals, nil
}

func toResponse(r entity.Waterintake) WaterintakeResponse {
	return WaterintakeResponse{
		ID:           r.ID,
		Amount:       r.Amount,
		TimeLogged:   r.TimeLogged,
		DailyLogID:   r.DailylogID,
		DailyLogDate: r.Dailylog.Date.Format(dateLayout),
		UserID:       r.Dailylog.UserID,
	}
}

// ---------- read ----------

// GET /waterintakes  (เฉพาะของตัวเอง)
func GetAll(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	var records []entity.Waterintake
	if err := config.DB().
		Joins("JOIN dailylogs d ON d.id = waterintakes.dailylog_id").
		Where("d.user_id = ? AND d.deleted_at IS NULL", userID).
		Preload("Dailylog").Find(&records).Error; err != nil {
		respondErr(c, err)
		return
	}
	c.JSON(http.StatusOK, records)
}

// GET /waterintakes/:id
func Get(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var record entity.Waterintake
	if err := config.DB().Preload("Dailylog").First(&record, id).Error; err != nil {
		respondErr(c, err)
		return
	}
	if record.Dailylog.UserID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
		return
	}
	c.JSON(http.StatusOK, record)
}

// GET /waterintakes/:id/today  (id = dailylog id)
func GetByDailyLogID(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	db := config.DB()

	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var dl entity.Dailylog
	if err := db.First(&dl, id).Error; err != nil {
		respondErr(c, err)
		return
	}
	if dl.UserID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
		return
	}

	var records []entity.Waterintake
	if err := db.Where("dailylog_id = ?", dl.ID).Preload("Dailylog").Find(&records).Error; err != nil {
		respondErr(c, err)
		return
	}
	if len(records) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "No water intake found"})
		return
	}

	response := make([]WaterintakeResponse, 0, len(records))
	for _, r := range records {
		response = append(response, toResponse(r))
	}
	c.JSON(http.StatusOK, response)
}

// ---------- write ----------

// POST /waterintakes/water  (สร้าง dailylog ของวันนั้นให้อัตโนมัติ)
func CreateWithLog(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	var p SWaterintakePayload
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}
	if !validAmount(p.Amount) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "amount must be between 10 and 2000 ml"})
		return
	}
	loggedAt, err := parseLoggedTime(p.TimeLogged)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid time. Use DD-MM-YYYY HH:MM (Thai time, not in the future, within 2 days)"})
		return
	}

	db := config.DB()
	day := timeutil.DateOf(loggedAt)
	goal, _ := waterbehavior.CalculatePersonalizedWaterGoal(db, userID)

	dl, err := getOrCreateDailylog(db, userID, day)
	if err != nil {
		respondErr(c, err)
		return
	}

	record, before, after, awarded, err := insertWithCap(db, userID, dl.ID, p.Amount, loggedAt, goal)
	if err != nil {
		respondErr(c, err)
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Water intake record created",
		"data":    record,
		"progress": gin.H{
			"date":              day.Format(dateLayout),
			"total_ml":          after,
			"goal_ml":           goal,
			"remaining_ml":      remaining(goal, after),
			"goal_reached":      goal > 0 && after >= goal,
			"just_reached_goal": goal > 0 && before < goal && after >= goal,
			"points_awarded": awarded,
		},
	})
}

// POST /waterintakes  (ระบุ dailylog_id เอง ต้องเป็นของตัวเอง)
func Create(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	var p WaterintakePayload
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}
	if !validAmount(p.Amount) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "amount must be between 10 and 2000 ml"})
		return
	}
	loggedAt, err := parseLoggedTime(p.TimeLogged)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid time. Use DD-MM-YYYY HH:MM"})
		return
	}

	db := config.DB()
	var dl entity.Dailylog
	if err := db.First(&dl, p.DailylogID).Error; err != nil {
		respondErr(c, err)
		return
	}
	if dl.UserID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
		return
	}
	if timeutil.DateOf(loggedAt).Format(dateLayout) != dl.Date.Format(dateLayout) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "time_logged does not match the daily log date"})
		return
	}

	goal, _ := waterbehavior.CalculatePersonalizedWaterGoal(db, userID)
	record, _, _, awarded, err := insertWithCap(db, userID, dl.ID, p.Amount, loggedAt, goal)
	if err != nil {
		respondErr(c, err)
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Water intake record created", "data": record, "points_awarded": awarded})
}

// PUT /waterintakes/:id  (แก้ amount / time_logged ภายในวันเดิมเท่านั้น)
func Update(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	
	var p WaterintakePayload
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}
	if !validAmount(p.Amount) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "amount must be between 10 and 2000 ml"})
		return
	}

	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	db := config.DB()
	var record entity.Waterintake
	if err := db.Preload("Dailylog").First(&record, id).Error; err != nil {
		respondErr(c, err)
		return
	}
	if record.Dailylog.UserID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
		return
	}

	loggedAt := record.TimeLogged
	if p.TimeLogged != "" {
		t, err := parseLoggedTime(p.TimeLogged)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid time. Use DD-MM-YYYY HH:MM"})
			return
		}
		if timeutil.DateOf(t).Format(dateLayout) != record.Dailylog.Date.Format(dateLayout) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "time_logged must stay within the same day"})
			return
		}
		loggedAt = t
	}

	err := db.Transaction(func(tx *gorm.DB) error {
		var dl entity.Dailylog
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&dl, record.DailylogID).Error; err != nil {
			return err
		}
		others, err := sumForLog(tx, record.DailylogID, record.ID)
		if err != nil {
			return err
		}
		if others+int(p.Amount) > maxPerDayML {
			return errDailyLimit
		}
		return tx.Model(&entity.Waterintake{}).Where("id = ?", record.ID).
			Updates(map[string]interface{}{"amount": p.Amount, "time_logged": loggedAt}).Error
	})
	if err != nil {
		respondErr(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Water intake updated"})
}

// DELETE /waterintakes/:id
func Delete(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	db := config.DB()
	var record entity.Waterintake
	if err := db.Preload("Dailylog").First(&record, id).Error; err != nil {
		respondErr(c, err)
		return
	}
	if record.Dailylog.UserID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
		return
	}
	if err := db.Delete(&entity.Waterintake{}, record.ID).Error; err != nil {
		respondErr(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Water intake record deleted"})
}

// ---------- streak & summary ----------

// GET /waterintakes/streak/:user_id  (ดูได้เฉพาะของตัวเอง)
func GetWaterIntakeStreak(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	if c.Param("user_id") != strconv.FormatUint(uint64(userID), 10) {
		c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
		return
	}

	db := config.DB()
	today := timeutil.Today()
	totals, err := dailyTotals(db, userID, today.AddDate(0, 0, -streakLookbackDays), today)
	if err != nil {
		respondErr(c, err)
		return
	}
	goal, _ := waterbehavior.CalculatePersonalizedWaterGoal(db, userID)

	c.JSON(http.StatusOK, gin.H{
		"user_id":  userID,
		"streak":   water.CalcStreak(totals, today, goal),
		"goal_ml":  goal,
		"today_ml": totals[today.Format(dateLayout)],
	})
}

// GET /waterintakes/summary
func GetTodaySummary(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	db := config.DB()
	today := timeutil.Today()
	totals, err := dailyTotals(db, userID, today.AddDate(0, 0, -streakLookbackDays), today)
	if err != nil {
		respondErr(c, err)
		return
	}
	minML, maxML := waterbehavior.CalculatePersonalizedWaterGoal(db, userID)
	todayML := totals[today.Format(dateLayout)]

	pct := 0
	if minML > 0 {
		pct = todayML * 100 / minML
	}

	week := make([]gin.H, 0, 7)
	for i := 6; i >= 0; i-- {
		d := today.AddDate(0, 0, -i).Format(dateLayout)
		week = append(week, gin.H{"date": d, "amount": totals[d], "goal_reached": minML > 0 && totals[d] >= minML})
	}

	c.JSON(http.StatusOK, gin.H{
		"date":         today.Format(dateLayout),
		"goal_ml":      minML,
		"max_ml":       maxML,
		"today_ml":     todayML,
		"remaining_ml": remaining(minML, todayML),
		"progress_pct": pct,
		"streak":       water.CalcStreak(totals, today, minML),
		"week":         week,
	})
}