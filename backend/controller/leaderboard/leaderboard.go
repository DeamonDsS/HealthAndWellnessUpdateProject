package leaderboard

import (
	"errors"
	"net/http"
	"strconv"


	"github.com/healthy/utils/authctx"
	"gorm.io/gorm/clause"
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"gorm.io/gorm"
)

type LeaderboardPayload struct {
	Point       uint  `json:"point"`
	UserID      uint  `json:"user_id"`
	AccessoryID *uint `json:"accessory_id"` 
}

type RankedPoint struct {
	Rank         int                  `json:"rank"`
	ID           uint                 `json:"id"`
	Point        uint                 `json:"point"`
	User         entity.User          `json:"user"`
	Accessory    *entity.Accessory    `json:"accessory"`
}

type UserLeaderboardResponse struct {
	ID          uint              `json:"id"`
	Point       uint              `json:"point"`
	User        UserResponse      `json:"user"`
	Accessory   *entity.Accessory `json:"accessory"`
	AccessoryID *uint             `json:"accessory_id"`
}

type UserResponse struct {
	ID              uint   `json:"ID"`
	UserName        string `json:"user_name"`
	AvatarURL       string `json:"avatar_url"`
	IsEmailVerified bool   `json:"is_email_verified"`
	AuthProvider    string `json:"auth_provider"`
}

type accessoryPayload struct {
	AccessoryID *uint `json:"accessory_id"` // null หรือ 0 = ถอดออก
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

	if result := db.Preload("User", publicUser).Preload("Accessory").Find(&points); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, points)
}

func Get(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var point entity.Leaderboard
	db := config.DB()

	if result := db.Preload("User", publicUser).Preload("Accessory").First(&point, id); result.Error != nil {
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
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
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

	// Increment points if provided
	if payload.Point > 0 {
		point.Point += payload.Point
	}

	// Only update AccessoryID if provided (don’t overwrite with null)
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
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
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

	result := db.Preload("User", publicUser).Preload("Accessory").Order("point desc").Find(&points)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, points)
}

func GetByUserID(c *gin.Context) {
	uid, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var point entity.Leaderboard
	db := config.DB()

	// 1. พยายามค้นหา Leaderboard record
	err := db.Preload("User").Preload("Accessory").Where("user_id = ?", uid).First(&point).Error
	
	if err != nil {
		// 2. ถ้า Error คือ "ไม่พบข้อมูล" (ผู้ใช้ใหม่)
		if errors.Is(err, gorm.ErrRecordNotFound) {
			var user entity.User
			// 2.1 ค้นหาข้อมูลจากตาราง users แทน
			if userErr := db.First(&user, uid).Error; userErr != nil {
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

	if err := db.Preload("User", publicUser).Preload("Accessory").Order("point desc").Find(&points).Error; err != nil {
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

// ResetAllPoints resets the score of all users to 0
func ResetAllPoints(c *gin.Context) {
	db := config.DB()

	// Update all records in the leaderboards table, setting the point column to 0
	result := db.Model(&entity.Leaderboard{}).Where("1 = 1").Update("point", 0)

	// Check for errors during the update process
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error( )})
		return
	}

	// Return a success message with the number of rows affected
	c.JSON(http.StatusOK, gin.H{
		"message":      "All user points have been reset to 0 successfully.",
		"affected_rows": result.RowsAffected,
	} )
}

func UpdateMyAccessory(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	var p accessoryPayload
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}
	db := config.DB()

	// ผู้ใช้ใหม่ยังไม่มีแถว: สร้างให้ (unique user_id กันซ้ำแม้กดพร้อมกัน)
	db.Omit(clause.Associations).Clauses(clause.OnConflict{DoNothing: true}).
		Create(&entity.Leaderboard{UserID: userID})
	var lb entity.Leaderboard
	if err := db.Where("user_id = ?", userID).First(&lb).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "leaderboard not found"})
		return
	}

	var value interface{} // nil = ถอดออก (NULL)
	if p.AccessoryID != nil && *p.AccessoryID > 0 {
		var acc entity.Accessory
		if err := db.First(&acc, *p.AccessoryID).Error; err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid accessory_id"})
			return
		}
		if int64(acc.RequiredPoints) > int64(lb.Point) {
			c.JSON(http.StatusForbidden, gin.H{
				"error": "not enough points", "required": acc.RequiredPoints, "current": lb.Point,
			})
			return
		}
		value = *p.AccessoryID
	}

	if err := db.Model(&entity.Leaderboard{}).Where("id = ?", lb.ID).
		Update("accessory_id", value).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	db.Preload("User").Preload("Accessory").First(&lb, lb.ID)
	c.JSON(http.StatusOK, gin.H{"message": "Accessory updated", "data": lb})
}

const defaultAccessoryID uint = 1
// EnsureMine สร้างแถว leaderboard ให้ผู้ใช้ที่ login อยู่ (ไม่รับ body, เรียกซ้ำได้)
func EnsureMine(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	db := config.DB()

	lb := entity.Leaderboard{UserID: userID}
	var n int64
	db.Model(&entity.Accessory{}).Where("id = ?", defaultAccessoryID).Count(&n)
	if n > 0 { // กัน FK พังถ้าไม่มี accessory id 1
		id := defaultAccessoryID
		lb.AccessoryID = &id
	}

	if err := db.Omit(clause.Associations).
		Clauses(clause.OnConflict{DoNothing: true}).Create(&lb).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "ok"})
}

// publicUser เลือกเฉพาะคอลัมน์ที่หน้า leaderboard ต้องใช้ (ต้องมี id ไม่งั้น Preload จับคู่ไม่ได้)
func publicUser(tx *gorm.DB) *gorm.DB {
	return tx.Select("id", "user_name", "avatar_url", "is_email_verified")
}