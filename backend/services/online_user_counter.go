package services

import (
	"log"

	"github.com/healthy/config"
	"github.com/healthy/entity"
)

// CountOnlineUsers นับจำนวนผู้ใช้ทั้งหมดที่กำลังออนไลน์
func CountOnlineUsers() int64 {
	db := config.DB()
	var count int64
	// Query ง่ายและเร็วมาก: แค่นับแถวที่ is_online เป็น true
	db.Model(&entity.User{}).Where("is_online = ?", true).Count(&count)
	return count
}




// SetUserOnline sets the user's online status to true
func SetUserOnline(userID uint) {
	db := config.DB()
	
	// อัปเดตสถานะผู้ใช้เป็น Online
	if err := db.Model(&entity.User{}).Where("id = ?", userID).Update("is_online", true).Error; err != nil {
		log.Printf("Error setting user %d online: %v", userID, err)
		return
	}
	
	log.Printf("User %d is now online", userID)
}

// SetUserOffline sets the user's online status to false
func SetUserOffline(userID uint) {
	db := config.DB()
	
	// อัปเดตสถานะผู้ใช้เป็น Offline
	if err := db.Model(&entity.User{}).Where("id = ?", userID).Update("is_online", false).Error; err != nil {
		log.Printf("Error setting user %d offline: %v", userID, err)
		return
	}
	
	log.Printf("User %d is now offline", userID)
}

// GetOnlineUsers returns a list of all currently online users
func GetOnlineUsers() ([]entity.User, error) {
	db := config.DB()
	var users []entity.User
	
	if err := db.Where("is_online = ?", true).Find(&users).Error; err != nil {
		log.Printf("Error getting online users: %v", err)
		return nil, err
	}
	
	return users, nil
}

// IsUserOnline checks if a specific user is currently online
func IsUserOnline(userID uint) (bool, error) {
	db := config.DB()
	var user entity.User
	
	if err := db.Select("is_online").Where("id = ?", userID).First(&user).Error; err != nil {
		log.Printf("Error checking if user %d is online: %v", userID, err)
		return false, err
	}
	
	return user.IsOnline, nil
}