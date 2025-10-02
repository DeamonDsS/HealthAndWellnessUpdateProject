package leaderboard

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"gorm.io/gorm"
)

type LeaderboardPayload struct {
	Point       uint  `json:"point"`
	UserID      uint  `json:"user_id"`
	AccessoryID *uint `json:"accessory_id"` // Make nullable to match entity
}

type RankedPoint struct {
	Rank         int                  `json:"rank"`
	ID           uint                 `json:"id"`
	Point        uint                 `json:"point"`
	User         entity.User          `json:"user"`
	Accessory    *entity.Accessory    `json:"accessory"` // Make nullable
}

// สร้าง Struct สำหรับ Response โดยเฉพาะ
type UserLeaderboardResponse struct {
	ID          uint              `json:"id"`
	Point       uint              `json:"point"`
	User        UserResponse      `json:"user"` // ใช้ UserResponse ที่เราจะสร้าง
	Accessory   *entity.Accessory `json:"accessory"`
	AccessoryID *uint             `json:"accessory_id"`
}

type UserResponse struct {
	ID              uint   `json:"ID"`
	UserName        string `json:"user_name"`
	AvatarURL       string `json:"avatar_url"`
	IsEmailVerified bool   `json:"is_email_verified"`
	AuthProvider    string `json:"auth_provider"` // ฟิลด์ที่เพิ่มเข้ามา
}




func validateLeaderboardPayload(db *gorm.DB, payload *LeaderboardPayload) error {
	// Validate UserID
	if err := db.Select("id").First(&entity.User{}, payload.UserID).Error; err != nil {
		return errors.New("invalid user_id")
	}

	// Validate AccessoryID if provided
	if payload.AccessoryID != nil && *payload.AccessoryID > 0 {
		if err := db.Select("id").First(&entity.Accessory{}, *payload.AccessoryID).Error; err != nil {
			return errors.New("invalid accessory_id")
		}
	}
	return nil
}

func GetAll(c *gin.Context) {
	var points []entity.Leaderboard
	db := config.DB()

	if result := db.Preload("User").Preload("Accessory").Find(&points); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, points)
}

func Get(c *gin.Context) {
	id := c.Param("id")
	var point entity.Leaderboard
	db := config.DB()

	if result := db.Preload("User").Preload("Accessory").First(&point, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Leaderboard not found"})
		return
	}

	c.JSON(http.StatusOK, point)
}

func Create(c *gin.Context) {
	var payload LeaderboardPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate that UserID exists
	db := config.DB()
	var user entity.User
	if err := db.First(&user, payload.UserID).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user_id"})
		return
	}

	// Validate AccessoryID if provided
	if payload.AccessoryID != nil && *payload.AccessoryID > 0 {
		var accessory entity.Accessory
		if err := db.First(&accessory, *payload.AccessoryID).Error; err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid accessory_id"})
			return
		}
	}

	point := entity.Leaderboard{
		Point:       payload.Point,
		UserID:      payload.UserID,
		AccessoryID: payload.AccessoryID,
	}

	if err := db.Create(&point).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Fetch the created record with relationships
	db.Preload("User").Preload("Accessory").First(&point, point.ID)

	c.JSON(http.StatusCreated, gin.H{"message": "Point created successfully", "data": point})
}

func Update(c *gin.Context) {
	id := c.Param("id")
	var payload LeaderboardPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	var point entity.Leaderboard
	db := config.DB()

	if err := db.First(&point, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Leaderboard record not found"})
		return
	}

	// Validate UserID
	var user entity.User
	if err := db.First(&user, payload.UserID).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user_id"})
		return
	}

	// Validate AccessoryID if provided
	if payload.AccessoryID != nil && *payload.AccessoryID > 0 {
		var accessory entity.Accessory
		if err := db.First(&accessory, *payload.AccessoryID).Error; err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid accessory_id"})
			return
		}
	}

	point.Point = payload.Point
	point.UserID = payload.UserID
	point.AccessoryID = payload.AccessoryID

	if err := db.Save(&point).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Fetch updated record with relationships
	db.Preload("User").Preload("Accessory").First(&point, point.ID)

	c.JSON(http.StatusOK, gin.H{"message": "Leaderboard updated successfully", "data": point})
}

func UpdateLeaderboardByUserID(c *gin.Context) {
	userID := c.Param("id") // user_id from URL
	var payload LeaderboardPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	db := config.DB()

	// Convert userID string to uint
	uid, err := strconv.ParseUint(userID, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	// Find the leaderboard entry by user_id
	var point entity.Leaderboard
	if err := db.Where("user_id = ?", uid).First(&point).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Leaderboard record not found for this user"})
		return
	}

	// ✅ Increment points if provided
	if payload.Point > 0 {
		point.Point += payload.Point
	}

	// ✅ Only update AccessoryID if provided (don’t overwrite with null)
	if payload.AccessoryID != nil {
		var accessory entity.Accessory
		if *payload.AccessoryID > 0 {
			if err := db.First(&accessory, *payload.AccessoryID).Error; err != nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid accessory_id"})
				return
			}
		}
		point.AccessoryID = payload.AccessoryID
	}

	if err := db.Save(&point).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Fetch updated record with relations
	db.Preload("User").Preload("Accessory").First(&point, point.ID)

	c.JSON(http.StatusOK, gin.H{"message": "Leaderboard updated successfully", "data": point})
}


func Delete(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var point entity.Leaderboard
	if err := db.First(&point, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	if err := db.Delete(&point).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Deleted successfully", "id": point.ID})
}

func GetAllByPoint(c *gin.Context) {
	var points []entity.Leaderboard
	db := config.DB()

	result := db.Preload("User").Preload("Accessory").Order("point desc").Find(&points)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, points)
}

// func GetByUserID(c *gin.Context) {
// 	userID := c.Param("id")
// 	var point entity.Leaderboard
// 	db := config.DB()

// 	// ดึงข้อมูลเหมือนเดิม
// 	if err := db.Preload("User").Preload("Accessory").Where("user_id = ?", userID).First(&point).Error; err != nil {
// 		c.JSON(http.StatusNotFound, gin.H{"error": "Leaderboard not found for user"} )
// 		return
// 	}

// 	// สร้าง UserResponse object
// 	userRes := UserResponse{
// 		ID:              point.User.ID,
// 		UserName:        point.User.UserName,
// 		AvatarURL:       point.User.AvatarURL,
// 		IsEmailVerified: point.User.IsEmailVerified,
// 	}

// 	// ตรวจสอบเงื่อนไขเพื่อกำหนด AuthProvider
// 	if point.User.Password == "" && point.User.IsEmailVerified {
// 		userRes.AuthProvider = "google"
// 	} else {
// 		userRes.AuthProvider = "local"
// 	}

// 	// สร้าง Response สุดท้าย
// 	response := UserLeaderboardResponse{
// 		ID:          point.ID,
// 		Point:       point.Point,
// 		User:        userRes, // ใส่ UserResponse ที่สร้างไว้
// 		Accessory:   point.Accessory,
// 		AccessoryID: point.AccessoryID,
// 	}

// 	c.JSON(http.StatusOK, response )
// }

func GetByUserID(c *gin.Context) {
	userID := c.Param("id")
	var point entity.Leaderboard
	db := config.DB()

	// 1. พยายามค้นหา Leaderboard record
	err := db.Preload("User").Preload("Accessory").Where("user_id = ?", userID).First(&point).Error
	
	if err != nil {
		// 2. ถ้า Error คือ "ไม่พบข้อมูล" (ผู้ใช้ใหม่)
		if errors.Is(err, gorm.ErrRecordNotFound) {
			var user entity.User
			// 2.1 ค้นหาข้อมูลจากตาราง users แทน
			if userErr := db.First(&user, userID).Error; userErr != nil {
				c.JSON(http.StatusNotFound, gin.H{"error": "User not found"} )
				return
			}

			// --- สร้าง UserResponse สำหรับผู้ใช้ใหม่ ---
			userRes := UserResponse{
				ID:              user.ID,
				UserName:        user.UserName,
				AvatarURL:       user.AvatarURL,
				IsEmailVerified: user.IsEmailVerified,
			}
			// กำหนด AuthProvider ตามตรรกะ
			if user.Password == "" && user.IsEmailVerified {
				userRes.AuthProvider = "google"
			} else {
				userRes.AuthProvider = "local"
			}

			// 2.2 สร้าง Leaderboard Response จำลอง
			mockResponse := UserLeaderboardResponse{
				ID:          0,       // ไม่มี ID ใน Leaderboard
				Point:       0,       // คะแนนเริ่มต้น
				User:        userRes, // ใส่ UserResponse ที่สร้าง
				Accessory:   nil,     // ยังไม่มี Accessory
				AccessoryID: nil,
			}
			
			c.JSON(http.StatusOK, mockResponse )
			return
		}

		// ถ้าเป็น Error อื่นๆ
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error: " + err.Error( )})
		return
	}

	// 3. --- กรณีปกติ: เจอข้อมูล Leaderboard ---
	
	// --- สร้าง UserResponse จากข้อมูลที่ได้ ---
	userRes := UserResponse{
		ID:              point.User.ID,
		UserName:        point.User.UserName,
		AvatarURL:       point.User.AvatarURL,
		IsEmailVerified: point.User.IsEmailVerified,
	}
	// กำหนด AuthProvider ตามตรรกะ (เหมือนเดิม)
	if point.User.Password == "" && point.User.IsEmailVerified {
		userRes.AuthProvider = "google"
	} else {
		userRes.AuthProvider = "local"
	}

	// สร้าง Response สุดท้ายที่สมบูรณ์
	response := UserLeaderboardResponse{
		ID:          point.ID,
		Point:       point.Point,
		User:        userRes, // ใส่ UserResponse ที่สร้าง
		Accessory:   point.Accessory,
		AccessoryID: point.AccessoryID,
	}

	c.JSON(http.StatusOK, response )
}

func GetRankedPoints(c *gin.Context) {
	var points []entity.Leaderboard
	db := config.DB()

	if err := db.Preload("User").Preload("Accessory").Order("point desc").Find(&points).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var ranked []RankedPoint
	for i, p := range points {
		ranked = append(ranked, RankedPoint{
			Rank:      i + 1,
			ID:        p.ID,
			Point:     p.Point,
			User:      p.User,
			Accessory: p.Accessory,
		})
	}
	c.JSON(http.StatusOK, ranked)
}

func GetUserRank(c *gin.Context) {
	userID := c.Param("id")
	db := config.DB()

	uid, err := strconv.ParseUint(userID, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"} )
		return
	}

	// 1. หาคะแนนของผู้ใช้คนนั้นก่อน
	var userPoint entity.Leaderboard
	if err := db.Select("point").Where("user_id = ?", uid).First(&userPoint).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found in leaderboard"} )
		return
	}

	// 2. นับจำนวนผู้ใช้ที่มีคะแนนสูงกว่า
	var rank int64
	db.Model(&entity.Leaderboard{}).Where("point > ?", userPoint.Point).Count(&rank)

	// 3. ดึงข้อมูลเต็มของผู้ใช้เพื่อส่งกลับ
	var userRankData entity.Leaderboard
	db.Preload("User").Preload("Accessory").First(&userRankData, "user_id = ?", uid)

	response := RankedPoint{
		Rank:      int(rank) + 1, // Rank คือจำนวนคนที่มีคะแนนสูงกว่า + 1
		ID:        userRankData.ID,
		Point:     userRankData.Point,
		User:      userRankData.User,
		Accessory: userRankData.Accessory,
	}

	c.JSON(http.StatusOK, response )
}

// func GetUserRank(c *gin.Context) {
// 	userID := c.Param("id")
// 	db := config.DB()

// 	// Convert userID to uint
// 	uid, err := strconv.ParseUint(userID, 10, 32)
// 	if err != nil {
// 		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
// 		return
// 	}

// 	var points []entity.Leaderboard
// 	if err := db.Preload("User").Preload("Accessory").Order("point desc").Find(&points).Error; err != nil {
// 		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
// 		return
// 	}

// 	for i, p := range points {
// 		if p.UserID == uint(uid) {
// 			rank := RankedPoint{
// 				Rank:      i + 1,
// 				ID:        p.ID,
// 				Point:     p.Point,
// 				User:      p.User,
// 				Accessory: p.Accessory,
// 			}
// 			c.JSON(http.StatusOK, rank)
// 			return
// 		}
// 	}

// 	c.JSON(http.StatusNotFound, gin.H{"error": "User not found in leaderboard"})
// }