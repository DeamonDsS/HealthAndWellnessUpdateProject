package exercise

import (
	"errors"
	"math"

	"github.com/healthy/entity"
	"github.com/healthy/services/points"
	"github.com/healthy/utils/timeutil"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const (
	GoalMinutes     = 30
	MinutesPerSet   = 2.5 // ต้องตรงกับ exerciseprogress.tsx
	MaxPerDayMin    = 600
	MaxBackdateDays = 2
	dateLayout      = "2006-01-02"
)

var (
	ErrForbidden  = errors.New("forbidden")
	ErrDateWindow = errors.New("daily log date out of allowed range")
	ErrDailyLimit = errors.New("daily exercise limit exceeded")
)

type Progress struct {
	TodayMinutes  int  `json:"today_minutes"`
	GoalMinutes   int  `json:"goal_minutes"`
	GoalReached   bool `json:"goal_reached"`
	PointsAwarded uint `json:"points_awarded"`
}

// EstimateMinutes: cardio ตามนาที + strength ตามเซต (ฟังก์ชันล้วน ทดสอบได้)
func EstimateMinutes(cardioMin, strengthSets int) int {
	return int(math.Round(float64(cardioMin) + float64(strengthSets)*MinutesPerSet))
}

func Calories(perMin float64, minutes int) float64 {
	return math.Round(perMin*float64(minutes)*10) / 10
}

func dayMinutes(tx *gorm.DB, dailylogID uint) (int, error) {
	var cardio, sets int64
	if err := tx.Model(&entity.CardioExercise{}).Where("dailylog_id = ?", dailylogID).
		Select("COALESCE(SUM(duration_min), 0)").Scan(&cardio).Error; err != nil {
		return 0, err
	}
	if err := tx.Model(&entity.StrengthExercise{}).Where("dailylog_id = ?", dailylogID).
		Select("COALESCE(SUM(sets), 0)").Scan(&sets).Error; err != nil {
		return 0, err
	}
	return EstimateMinutes(int(cardio), int(sets)), nil
}

// RecordEntry บันทึกรายการออกกำลังกายภายใต้ล็อกของ dailylog แล้วให้แต้มเมื่อข้ามเป้าครั้งแรกของวัน
// create ต้องสร้างแถวด้วย tx ที่ส่งเข้ามา เพื่อให้อยู่ใน transaction เดียวกัน
func RecordEntry(db *gorm.DB, userID, dailylogID uint, create func(tx *gorm.DB) error) (Progress, error) {
	prog := Progress{GoalMinutes: GoalMinutes}

	err := db.Transaction(func(tx *gorm.DB) error {
		var dl entity.Dailylog
		if e := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&dl, dailylogID).Error; e != nil {
			return e
		}
		if dl.UserID != userID {
			return ErrForbidden
		}

		// cron สร้าง dailylog ล่วงหน้า 7 วัน ห้ามบันทึกลงวันอนาคต (กันฟาร์มแต้มล่วงหน้า)
		day := dl.Date.Format(dateLayout)
		today := timeutil.Today()
		if day > today.Format(dateLayout) || day < today.AddDate(0, 0, -MaxBackdateDays).Format(dateLayout) {
			return ErrDateWindow
		}

		before, e := dayMinutes(tx, dailylogID)
		if e != nil {
			return e
		}
		if e := create(tx); e != nil {
			return e
		}
		after, e := dayMinutes(tx, dailylogID)
		if e != nil {
			return e
		}
		if after > MaxPerDayMin {
			return ErrDailyLimit // rollback ทั้งก้อน
		}

		prog.TodayMinutes = after
		prog.GoalReached = after >= GoalMinutes
		if before < GoalMinutes && after >= GoalMinutes {
			given, e := points.AwardPoints(tx, userID, points.ExerciseGoalPoints, points.SourceExerciseGoal, day)
			if e != nil {
				return e
			}
			if given {
				prog.PointsAwarded = points.ExerciseGoalPoints
			}
		}
		return nil
	})
	return prog, err
}