package authctx

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

// UserID คืน id ของผู้ใช้จาก token (ที่ middleware Authorizes ใส่ไว้)
func UserID(c *gin.Context) (uint, bool) {
	v, ok := c.Get("userID")
	if !ok {
		return 0, false
	}
	id, ok := v.(uint)
	return id, ok
}

// ParamID อ่าน path param เป็นตัวเลข ถ้าไม่ใช่ตัวเลขตอบ 400 เอง
func ParamID(c *gin.Context, name string) (uint, bool) {
	v, err := strconv.ParseUint(c.Param(name), 10, 32)
	if err != nil || v == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid " + name})
		return 0, false
	}
	return uint(v), true
}