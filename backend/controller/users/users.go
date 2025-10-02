package users

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"golang.org/x/crypto/bcrypt"
)

type UserUpdatePayload struct {
	UserName  string `json:"user_name"`
	Email     string `json:"email"`
	AvatarURL string `json:"avatar_url"`
	IsOnline  bool   `json:"is_online"`
}

type AdminUpdatePayload struct {
	UserName        string `json:"user_name"`
	Email           string `json:"email"`
	AvatarURL       string `json:"avatar_url"`
	RoleID          uint   `json:"role_id"`
	IsEmailVerified bool   `json:"is_email_verified"`
}

type ChangePasswordPayload struct {
	OldPassword string `json:"old_password"`
	NewPassword string `json:"new_password"`
}

// Payload สำหรับการอัปเดตโปรไฟล์โดยผู้ใช้เอง
type UserProfileUpdatePayload struct {
	UserName  string `json:"user_name"`
	AvatarURL string `json:"avatar_url,omitempty"`
}

// GetAll: ดึงผู้ใช้ทั้งหมด

func GetAll(c *gin.Context) {
	// --- 1. รับค่า Query Parameters ทั้งหมด ---
	search := c.Query("search")
	roleID := c.Query("role_id")
	isOnline := c.Query("is_online")
	isEmailVerified := c.Query("is_email_verified") // <-- เพิ่มตัวแปรนี้

	db := config.DB()
	query := db.Model(&entity.User{})

	// --- 2. สร้าง Query แบบไดนามิกตามฟิลเตอร์ที่ได้รับ ---
	if search != "" {
		query = query.Where("user_name LIKE ? OR email LIKE ?", "%"+search+"%", "%"+search+"%")
	}
	if roleID != "" {
		query = query.Where("role_id = ?", roleID)
	}
	if isOnline != "" {
		onlineStatus, err := strconv.ParseBool(isOnline)
		if err == nil {
			query = query.Where("is_online = ?", onlineStatus)
		}
	}
	// --- *** ส่วนที่เพิ่มเข้ามา *** ---
	if isEmailVerified != "" {
		verifiedStatus, err := strconv.ParseBool(isEmailVerified)
		if err == nil {
			query = query.Where("is_email_verified = ?", verifiedStatus)
		}
	}
	// --- จบส่วนที่เพิ่ม ---

	// --- 3. จัดการ Pagination ---
	var pagination entity.Pagination
	if err := c.ShouldBindQuery(&pagination); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid pagination parameters"})
		return
	}
	if pagination.Page <= 0 {
		pagination.Page = 1
	}
	if pagination.PageSize <= 0 {
		pagination.PageSize = 20 // ตั้งค่า default
	}
	offset := (pagination.Page - 1) * pagination.PageSize

	// --- 4. นับจำนวนผลลัพธ์ทั้งหมด (หลังจากกรองแล้ว) สำหรับ Pagination ---
	var totalCount int64
	if err := query.Count(&totalCount).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to count users"})
		return
	}

	// --- 5. ดึงข้อมูลผู้ใช้ตามหน้า (Paginated Data) ---
	var users []entity.User
	if err := query.Offset(offset).Limit(pagination.PageSize).Preload("Roles").Find(&users).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve users"})
		return
	}

	// --- 6. สร้างข้อมูลสรุป (Summary) ---
	// **ข้อเสนอแนะ:** การคำนวณ summary จาก query ที่กรองแล้วจะให้ข้อมูลที่ตรงกับสิ่งที่ผู้ใช้เห็นมากขึ้น
	var totalAdmins, totalOnline, totalOffline int64

	// สร้าง query ใหม่สำหรับ summary เพื่อไม่ให้กระทบกับ query หลัก
	summaryQuery := db.Model(&entity.User{})
	if search != "" { // ใช้เงื่อนไข search เดียวกัน
		summaryQuery = summaryQuery.Where("user_name LIKE ? OR email LIKE ?", "%"+search+"%", "%"+search+"%")
	}

	// นับจำนวนจาก query ที่กรองแล้ว
	summaryQuery.Where("role_id = ?", 1).Count(&totalAdmins)
	summaryQuery.Where("is_online = ?", true).Count(&totalOnline)
	summaryQuery.Where("is_online = ?", false).Count(&totalOffline)

	summary := map[string]interface{}{
		"total_users":   totalCount, // จำนวนผู้ใช้ทั้งหมดที่ตรงตามเงื่อนไข
		"total_admins":  totalAdmins,
		"total_online":  totalOnline,
		"total_offline": totalOffline,
	}

	// --- 7. ส่งข้อมูลกลับในรูปแบบ JSON ที่ถูกต้อง ---
	// **ข้อเสนอแนะ:** จัดกลุ่มข้อมูล pagination ไว้ใน object เดียวกัน
	c.JSON(http.StatusOK, gin.H{
		"data":    users,
		"summary": summary,
		"page":        pagination.Page,
		"page_size":   pagination.PageSize,
		"total_count": totalCount,
		"total_pages": (totalCount + int64(pagination.PageSize) - 1) / int64(pagination.PageSize),
	})
}

// Get: ดึงข้อมูลผู้ใช้ตาม ID
func Get(c *gin.Context) {
	ID := c.Param("id")
	var user entity.User

	db := config.DB()
	if result := db.Preload("Roles").First(&user, ID); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, user)
}
func GetCurrentUser(c *gin.Context) {
    claims := c.MustGet("token").(*services.JwtClaim)
    userID := claims.UserID

    var user entity.User
    db := config.DB()

    if err := db.First(&user, userID).Error; err != nil {
        c.JSON(http.StatusNotFound, gin.H{"error": "User not found"} )
        return
    }

    c.JSON(http.StatusOK, gin.H{
        "user_id":       user.ID,
        "email":         user.Email,
        "role":          user.RoleID,
        "accept_policy": user.AcceptPolicy,
        "user_name":     user.UserName,
        "avatar_url":    user.AvatarURL,
    } )
}

func UpdateUserByAdmin(c *gin.Context) {
	var payload AdminUpdatePayload
	id := c.Param("id")

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload"})
		return
	}

	var user entity.User
	db := config.DB()
	result := db.First(&user, id)

	if result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	// อัปเดตฟิลด์
	user.RoleID = payload.RoleID
	user.IsEmailVerified = payload.IsEmailVerified

	// บันทึก
	if err := db.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user"})
		return
	}
	services.ActivityLog(c, 3, 2, user.ID, &user.ID)
	c.JSON(http.StatusOK, gin.H{"message": "User updated successfully by admin"})
}

// PUT /user/profile/:id
// func UpdateUserSelf(c *gin.Context) {
// 	var payload UserUpdatePayload
// 	id := c.Param("id")

// 	if err := c.ShouldBindJSON(&payload); err != nil {
// 		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload"})
// 		return
// 	}

// 	var user entity.User
// 	db := config.DB()
// 	result := db.First(&user, id)

// 	if result.Error != nil {
// 		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
// 		return
// 	}

// 	// อัปเดตฟิลด์ที่อนุญาต
// 	user.UserName = payload.UserName
// 	user.Email = payload.Email
// 	user.AvatarURL = payload.AvatarURL
// 	user.IsOnline = payload.IsOnline

// 	if err := db.Save(&user).Error; err != nil {
// 		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user"})
// 		return
// 	}
// 	services.ActivityLog(c, 2, 2, user.ID, &user.ID)
// 	c.JSON(http.StatusOK, gin.H{"message": "User updated successfully"})
// }

// PUT /user/profile/:id
func UpdateUserSelf(c *gin.Context) {
	var payload map[string]interface{} // เปลี่ยนเป็น map
	id := c.Param("id")

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload"} )
		return
	}

	// สร้าง map สำหรับเก็บข้อมูลที่จะอัปเดตเท่านั้น
	updates := make(map[string]interface{})

	// ตรวจสอบแต่ละฟิลด์ที่อนุญาตให้อัปเดต
	if val, ok := payload["user_name"]; ok {
		updates["user_name"] = val
	}
	if val, ok := payload["email"]; ok {
		updates["email"] = val
	}
	if val, ok := payload["avatar_url"]; ok {
		updates["avatar_url"] = val
	}
	if val, ok := payload["is_online"]; ok {
		updates["is_online"] = val
	}

	// ถ้าไม่มีข้อมูลอะไรให้อัปเดตเลย ก็ไม่ต้องทำอะไร
	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No update fields provided"} )
		return
	}

	db := config.DB()
	// ใช้ Model(&entity.User{}).Where("id = ?", id).Updates(updates)
	// เพื่ออัปเดตเฉพาะฟิลด์ที่ระบุใน map `updates`
	result := db.Model(&entity.User{}).Where("id = ?", id).Updates(updates)

	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user"} )
		return
	}

	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found or no changes made"} )
		return
	}

	// Activity Log อาจจะต้องดึง user มาใหม่เพื่อเอา ID
	var user entity.User
	db.First(&user, id)
	services.ActivityLog(c, 2, 2, user.ID, &user.ID)

	c.JSON(http.StatusOK, gin.H{"message": "User updated successfully"} )
}

func ChangePassword(c *gin.Context) {
	var payload ChangePasswordPayload
	userID := c.Param("id")

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	var user entity.User
	db := config.DB()
	result := db.First(&user, userID)
	if result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	// ตรวจสอบว่า old password ตรงกับรหัสเดิมหรือไม่
	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(payload.OldPassword)); err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Old password is incorrect"})
		return
	}

	// เข้ารหัสรหัสผ่านใหม่
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(payload.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash new password"})
		return
	}

	user.Password = string(hashedPassword)

	// อัปเดตรหัสผ่าน
	if err := db.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update password"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Password changed successfully"})
}

func Delete(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var user entity.User
	if err := db.First(&user, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "id not found"})
		return
	}

	if err := db.Delete(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete user"})
		return
	}
	services.ActivityLog(c, 3, 2, user.ID, &user.ID)
	c.JSON(http.StatusOK, gin.H{"message": "Deleted successful"})
}


func UpdateUserProfile(c *gin.Context) {
	// --- 1. ดึง ID ผู้ใช้จาก URL Parameter ---
	targetUserIDStr := c.Param("id")
	targetUserID, err := strconv.ParseUint(targetUserIDStr, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID format"} )
		return
	}

	// --- 2. ตรวจสอบสิทธิ์: ผู้ใช้ที่ล็อกอินอยู่เป็นเจ้าของโปรไฟล์หรือไม่? ---
	claims, exists := c.Get("token")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization token not found"} )
		return
	}
	
	jwtClaims := claims.(*services.JwtClaim)
	loggedInUserID := jwtClaims.UserID

	// เปรียบเทียบ ID ที่ล็อกอินกับ ID ใน URL
	if uint(loggedInUserID) != uint(targetUserID) {
		c.JSON(http.StatusForbidden, gin.H{"error": "You are not authorized to update this profile"} )
		return
	}

	// --- 3. Bind JSON Payload ---
	var payload UserProfileUpdatePayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload", "details": err.Error( )})
		return
	}

	// --- 4. ค้นหาผู้ใช้ในฐานข้อมูล ---
	var user entity.User
	db := config.DB()
	if err := db.First(&user, loggedInUserID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"} )
		return
	}

	// --- 5. อัปเดตข้อมูลผู้ใช้ ---
	// ใช้ Map เพื่ออัปเดตเฉพาะฟิลด์ที่มีการส่งค่ามา ป้องกันการเขียนทับด้วยค่าว่าง
	updates := make(map[string]interface{})

	if payload.UserName != "" && payload.UserName != user.UserName {
		updates["user_name"] = payload.UserName
	}
	if payload.AvatarURL != "" && payload.AvatarURL != user.AvatarURL {
		updates["avatar_url"] = payload.AvatarURL
	}

	// ตรวจสอบว่ามีข้อมูลให้อัปเดตหรือไม่
	if len(updates) == 0 {
		c.JSON(http.StatusOK, gin.H{"message": "No changes detected", "data": user} )
		return
	}

	// --- 6. บันทึกการเปลี่ยนแปลงลงฐานข้อมูล ---
	if err := db.Model(&user).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user profile"} )
		return
	}

	// --- 7. บันทึก Log และส่ง Response ---
	services.ActivityLog(c, 2, 2, user.ID, &user.ID) // สมมติ: ActionID=2 (Update), TargetType=2 (User)
	c.JSON(http.StatusOK, gin.H{
		"message": "User profile updated successfully",
		"data":    user, // ส่งข้อมูลผู้ใช้ที่อัปเดตแล้วกลับไป
	} )
}
