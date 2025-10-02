package services

import "github.com/gin-gonic/gin"

func GetTokenUser(c *gin.Context) *uint {
	if token, exists := c.Get("token"); exists {
		claims := token.(*JwtClaim)
		return &claims.UserID
	}
	return nil
}
