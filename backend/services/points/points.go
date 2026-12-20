package points

import (
	"time"

	"github.com/healthy/entity"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// แหล่งที่มาของแต้ม
const (
	SourceWaterGoal = "water_goal"
	WaterGoalPoints = 50
)

const (
	SourceExerciseGoal = "exercise_goal"
	ExerciseGoalPoints = 50
)

const (
	SourceHealthTip = "health_tip"
	SourceQuest     = "quest"
)

const (
	SourceSubmission = "submission"
	SubmissionPoints = 30
)

const SourceQuiz = "quiz"

// accessory เริ่มต้นของแถว leaderboard ใหม่ (ต้องตรงกับ leaderboard.defaultAccessoryID)
const defaultAccessoryID uint = 1

func newLeaderboardRow(tx *gorm.DB, userID, point uint) entity.Leaderboard {
	lb := entity.Leaderboard{UserID: userID, Point: point}
	var n int64
	if err := tx.Model(&entity.Accessory{}).Where("id = ?", defaultAccessoryID).Count(&n).Error; err == nil && n > 0 {
		id := defaultAccessoryID
		lb.AccessoryID = &id
	}
	return lb
}

// AwardPoints ให้แต้มแบบ idempotent ต้องเรียกภายใน transaction เดียวกับเหตุการณ์ที่ให้แต้ม
// คืน true = ให้แต้มจริง, false = เหตุการณ์นี้เคยให้ไปแล้ว (ไม่ใช่ error)
func AwardPoints(tx *gorm.DB, userID, amount uint, source, ref string) (bool, error) {
	if userID == 0 || amount == 0 || source == "" || ref == "" {
		return false, nil
	}

	// 1) จดลงสมุดบัญชี ชน unique = เคยให้แล้ว
	res := tx.Omit(clause.Associations).
		Clauses(clause.OnConflict{DoNothing: true}).
		Create(&entity.PointLog{UserID: userID, Source: source, SourceRef: ref, Amount: amount})
	if res.Error != nil {
		return false, res.Error
	}
	if res.RowsAffected == 0 {
		return false, nil
	}

	// 2) บวกแต้มใน leaderboards แบบ atomic แถวใหม่ได้ accessory เริ่มต้น แถวเดิมแก้แค่ point/updated_at
	row := newLeaderboardRow(tx, userID, amount)
	err := tx.Omit(clause.Associations).
		Clauses(clause.OnConflict{
			Columns: []clause.Column{{Name: "user_id"}},
			DoUpdates: clause.Assignments(map[string]interface{}{
				"point":      gorm.Expr("leaderboards.point + ?", amount),
				"updated_at": time.Now(),
			}),
		}).
		Create(&row).Error
	if err != nil {
		return false, err
	}
	return true, nil
}

// แต้มต่อข้อที่ตอบถูก ตามความยาก (ที่เดียวที่กำหนด ทั้ง attempt และ session ใช้ร่วมกัน)
func QuizPoints(difficulty string) uint {
	switch difficulty {
	case "hard":
		return 30
	case "medium":
		return 20
	default:
		return 10
	}
}