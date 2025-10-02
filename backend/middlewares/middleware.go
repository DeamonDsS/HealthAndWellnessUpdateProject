package middlewares

import (
	"log"
	"net/http"
	"os"

	"strings"

	"github.com/healthy/services"

	"github.com/gin-gonic/gin"
)

var HashKey = []byte("very-secret")

var BlockKey = []byte("a-lot-secret1234")

// Authorization เป็นฟังก์ชั่นตรวจเช็ค Cookie

func Authorizes() gin.HandlerFunc {

	return func(c *gin.Context) {

		clientToken := c.Request.Header.Get("Authorization")

		if clientToken == "" {

			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "No Authorization header provided"})

			return

		}

		extractedToken := strings.Split(clientToken, "Bearer ")

		if len(extractedToken) == 2 {

			clientToken = strings.TrimSpace(extractedToken[1])

		} else {

			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Incorrect Format of Authorization Token"})

			return

		}

		jwtWrapper := services.JwtWrapper{

			SecretKey: os.Getenv("JWT_SECRET_KEY"),

			Issuer: "AuthService",
		}

		claims, err := jwtWrapper.ValidateToken(clientToken)

		if err != nil {

			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": err.Error()})

			return

		}
		c.Set("token", claims)
		c.Set("userID", claims.UserID)

		services.Ping(claims.UserID)

		c.Next()

	}

}

func AuthorizesAdmin() gin.HandlerFunc {
	return func(c *gin.Context) {
		claims, ok := c.MustGet("token").(*services.JwtClaim)
		if !ok {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Invalid token claims"})
			return
		}

		if claims.RoleID != 1 {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Permission denied"})
			return
		}

		c.Next()
	}
}

func OptionalAuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.Next()
			return
		}

		// ตัดคำว่า "Bearer " ออก
		tokenParts := strings.Split(authHeader, "Bearer ")
		if len(tokenParts) != 2 {
			c.Next()
			return
		}
		clientToken := strings.TrimSpace(tokenParts[1])

		// ใช้ ValidateToken จาก JwtWrapper
		jwtWrapper := services.JwtWrapper{
			SecretKey: os.Getenv("JWT_SECRET_KEY"),
			Issuer:    "AuthService",
		}
		claims, err := jwtWrapper.ValidateToken(clientToken)
		if err != nil {
			c.Next()
			return
		}

		// inject token เข้า context
		c.Set("token", claims)
		c.Next()
	}
}

// ServiceAuthMiddleware ตรวจสอบ API Key สำหรับการสื่อสารระหว่าง Service
func ServiceAuthMiddleware() gin.HandlerFunc {
	// ดึงค่า API Key ที่ถูกต้องจาก Environment Variable (.env)
	requiredAPIKey := os.Getenv("INTERNAL_SERVICE_API_KEY")

	if requiredAPIKey == "" {
		// ถ้าไม่ได้ตั้งค่า API Key ไว้ใน .env ให้แจ้งเตือนและไม่ป้องกัน
		// เพื่อให้ตอนพัฒนาง่ายขึ้น แต่ใน Production จริงควรจะให้ระบบหยุดทำงาน
		log.Println("WARNING: INTERNAL_SERVICE_API_KEY is not set. Service-to-service endpoints are not protected.")
		return func(c *gin.Context) {
			c.Next()
		}
	}

	return func(c *gin.Context) {
		// ดึงค่า Key จาก Header ที่ชื่อ "X-API-KEY"
		providedKey := c.GetHeader("X-API-KEY")

		if providedKey != requiredAPIKey {
			// ถ้า Key ไม่ถูกต้องหรือไม่ได้ส่งมา ให้ปฏิเสธทันที
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized: Invalid or missing service API Key"} )
			return
		}

		// ถ้า Key ถูกต้อง ให้ทำ Request ต่อไป
		c.Next()
	}
}
