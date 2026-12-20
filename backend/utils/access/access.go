package access

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/utils/authctx"
)


const AdminRoleID uint = 1

// CanAccessUser: เจ้าของข้อมูลหรือ admin เท่านั้น ถ้าไม่ผ่านตอบ 401/403
func CanAccessUser(c *gin.Context, ownerID uint) bool {
	uid, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return false
	}
	if uid == ownerID {
		return true
	}
	var u entity.User
	if err := config.DB().Select("id", "role_id").First(&u, uid).Error; err == nil && u.RoleID == AdminRoleID {
		return true
	}
	c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
	return false
}

// RequireUserParam: อ่าน :name เป็น user id (ตอบ 400 ถ้าไม่ใช่ตัวเลข) แล้วตรวจสิทธิ์
func RequireUserParam(c *gin.Context, name string) (uint, bool) {
	id, ok := authctx.ParamID(c, name)
	if !ok {
		return 0, false
	}
	return id, CanAccessUser(c, id)
}

// IsAdmin เช็ก role จาก DB (ตรงกับ CanAccessUser) ใช้เลือกว่าจะส่งข้อมูลระดับไหน
func IsAdmin(c *gin.Context) bool {
	uid, ok := authctx.UserID(c)
	if !ok {
		return false
	}
	var u entity.User
	return config.DB().Select("id", "role_id").First(&u, uid).Error == nil && u.RoleID == AdminRoleID
}