package services

import (
	
	"log"
	"time"

	"github.com/healthy/entity"
	"gorm.io/gorm"
)

// AchievementService handles the business logic for achievements.
type AchievementService struct {
	DB *gorm.DB
	// สามารถเพิ่ม NotificationService เข้ามาได้ในอนาคต
	// Notifier *NotificationService
}

// NewAchievementService creates a new instance of AchievementService.
func NewAchievementService(db *gorm.DB) *AchievementService {
	return &AchievementService{DB: db}
}

// CheckAndGrantAchievements is the core function to check and grant achievements.
// It should be called after a user performs a significant action.
//
// Parameters:
//   - userID: The ID of the user who performed the action.
//   - triggerType: A string constant representing the action (e.g., "ARTICLE_PUBLISH", "LOGIN_STREAK").
//   - currentValue: The user's current progress for this trigger type (e.g., total articles published, number of consecutive login days).
func (s *AchievementService) CheckAndGrantAchievements(userID uint, triggerType string, currentValue int) error {
	log.Printf("Checking achievements for UserID: %d, Trigger: %s, Value: %d", userID, triggerType, currentValue)

	// 1. ค้นหา Achievements ทั้งหมดที่เกี่ยวข้องกับ Trigger นี้ ที่ผู้ใช้ยังไม่ได้รับ
	var achievementsToProcess []entity.Achievement
	
	// Subquery เพื่อหา achievement_id ที่ผู้ใช้คนนี้ได้รับไปแล้ว
	subQuery := s.DB.Model(&entity.UserAchievement{}).Select("achievement_id").Where("user_id = ?", userID)

	// ค้นหา achievements ที่มี triggerType ตรงกัน และ ID ไม่อยู่ในรายการที่ผู้ใช้เคยได้รับแล้ว
	err := s.DB.Where("trigger_type = ? AND id NOT IN (?)", triggerType, subQuery).
		Find(&achievementsToProcess).Error

	if err != nil {
		log.Printf("Error finding achievements to process for UserID %d: %v", userID, err)
		return err
	}

	if len(achievementsToProcess) == 0 {
		// ไม่มี Achievement ใหม่ๆ ให้ตรวจสอบสำหรับ Trigger นี้
		return nil
	}

	// 2. วนลูปตรวจสอบแต่ละ Achievement ที่ยังไม่ได้รับ
	var grantedAchievements []entity.Achievement
	for _, achievement := range achievementsToProcess {
		// 3. ตรวจสอบเงื่อนไข (Threshold)
		if currentValue >= achievement.TriggerThreshold {
			// เงื่อนไขสำเร็จ! ทำการมอบ Achievement
			log.Printf("Granting achievement '%s' to UserID %d", achievement.Name, userID)

			userAchievement := entity.UserAchievement{
				UserID:        userID,
				AchievementID: achievement.ID,
				UnlockedAt:    time.Now(),
			}

			// ใช้ Transaction เพื่อความปลอดภัยของข้อมูล
			err := s.DB.Transaction(func(tx *gorm.DB) error {
				// สร้าง запись ใน user_achievements
				if err := tx.Create(&userAchievement).Error; err != nil {
					return err
				}

				// (Optional) เพิ่มคะแนนให้ผู้ใช้
				if achievement.Points > 0 {
					// สมมติว่าคุณมี logic การให้คะแนน
					// err := tx.Model(&entity.User{}).Where("id = ?", userID).UpdateColumn("points", gorm.Expr("points + ?", achievement.Points)).Error
					// if err != nil {
					// 	return err
					// }
				}
				
				return nil
			})

			if err != nil {
				log.Printf("Failed to grant achievement ID %d to UserID %d: %v", achievement.ID, userID, err)
				// ไม่ return error ทันที เพื่อให้การตรวจสอบ achievement อื่นๆ ดำเนินต่อไป
				continue 
			}
			
			grantedAchievements = append(grantedAchievements, achievement)
		}
	}

	// 4. (Optional) ส่ง Notification หลังจากตรวจสอบทั้งหมดเสร็จสิ้น
	if len(grantedAchievements) > 0 {
		// ที่จุดนี้ คุณสามารถเรียกใช้ Notification Service เพื่อแจ้งเตือนผู้ใช้
		// s.Notifier.SendAchievementUnlockedNotification(userID, grantedAchievements)
		log.Printf("Successfully granted %d new achievements to UserID %d.", len(grantedAchievements), userID)
	}

	return nil
}
