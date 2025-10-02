package services

import (
	"fmt"

	"github.com/healthy/config"
	"github.com/healthy/entity"
	"gorm.io/gorm"
)

type NotificationService struct {
	db *gorm.DB
}

func NewNotificationService(db *gorm.DB) *NotificationService {
	return &NotificationService{db: db}
}

func (s *NotificationService) Create(notification *entity.Notification) error {
	return s.db.Create(notification).Error
}

func (s *NotificationService) CreateToAdmin(notification *entity.Notification) ([]entity.Notification, error) {
	db := config.DB()
	var admins []entity.User
	var created []entity.Notification

	if err := db.Where("role_id = ?", 1).Find(&admins).Error; err != nil {
		return nil, err
	}

	for _, admin := range admins {
		noti := *notification
		noti.ReceiverID = admin.ID

		if err := s.db.Create(&noti).Error; err != nil {
			return nil, err
		}
		created = append(created, noti)
	}

	return created, nil
}

func (s *NotificationService) GetByUser(userID uint) ([]entity.Notification, error) {
	var notis []entity.Notification
	err := s.db.Where("receiver_id = ?", userID).Order("created_at desc").Find(&notis).Error
	return notis, err
}

func (s *NotificationService) MarkAsRead(id uint) error {
	return s.db.Model(&entity.Notification{}).Where("id = ?", id).Update("is_read", true).Error
}

func (s *NotificationService) MarkAllAsRead(userID uint) error {
	result := s.db.Model(&entity.Notification{}).
    Where("receiver_id = ? AND is_read = ?", userID, 0).
    Update("is_read", 1)

	fmt.Printf("Updated %d notifications for user %d\n", result.RowsAffected, userID)
	return result.Error
}

func (s *NotificationService) DeleteAllByUser(userID uint) error {
    return s.db.Where("receiver_id = ?", userID).Delete(&entity.Notification{}).Error
}