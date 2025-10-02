package users

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"github.com/joho/godotenv"
	"golang.org/x/oauth2"
	"golang.org/x/oauth2/google"
)

var GoogleOAuthConfig *oauth2.Config

func init() {
	// โหลดค่าจากไฟล์ .env
	if err := godotenv.Load(); err != nil {
		panic("Error loading .env file")
	}

	// อ่านค่าจากไฟล์ .env
	CLIENT_ID := os.Getenv("GOOGLE_CLIENT_ID")
	SECRET := os.Getenv("GOOGLE_CLIENT_SECRET")
	SERVER_URL := os.Getenv("SERVER")
	GoogleOAuthConfig = &oauth2.Config{
		ClientID:     CLIENT_ID,
		ClientSecret: SECRET,
		RedirectURL:  SERVER_URL + "/auth/google/callback",
		Scopes:       []string{"profile", "email"},
		Endpoint:     google.Endpoint,
	}
}

// ดึงข้อมูลผู้ใช้จาก Google
func GetGoogleUserInfo(accessToken string) (map[string]interface{}, error) {
	client := &http.Client{}
	req, _ := http.NewRequest("GET", "https://www.googleapis.com/oauth2/v2/userinfo", nil)
	req.Header.Set("Authorization", "Bearer "+accessToken)
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	var userInfo map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&userInfo); err != nil {
		return nil, err
	}
	return userInfo, nil
}

func DownloadImage(url, filepath string) error {
	resp, err := http.Get(url)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	out, err := os.Create(filepath)
	if err != nil {
		return err
	}
	defer out.Close()

	_, err = io.Copy(out, resp.Body)
	return err
}

// เริ่ม OAuth Login
func GoogleLogin(c *gin.Context) {
	url := GoogleOAuthConfig.AuthCodeURL("state-token", oauth2.AccessTypeOffline)
	c.Redirect(http.StatusTemporaryRedirect, url)
}

// รับ Callback จาก Google
func GoogleCallback(c *gin.Context) {
	code := c.Query("code")
	token, err := GoogleOAuthConfig.Exchange(context.Background(), code)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "แลกเปลี่ยน Token ไม่สำเร็จ"})
		return
	}

	userInfo, err := GetGoogleUserInfo(token.AccessToken)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ดึงข้อมูลผู้ใช้ล้มเหลว"})
		return
	}

	filename := fmt.Sprintf("uploads/%s.jpg", userInfo["name"].(string))
	err = DownloadImage(userInfo["picture"].(string), filename)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ดาวน์โหลดภาพโปรไฟล์ไม่สำเร็จ"})
		return
	}
	avatarURL := fmt.Sprintf("%s/%s", os.Getenv("SERVER"), filename)
	db := config.DB()
	var user entity.User
	

	db.Where(entity.User{}).
		FirstOrCreate(&user, entity.User{
			UserName:        userInfo["name"].(string),
			Email:           userInfo["email"].(string),
			AvatarURL:       avatarURL,
			RoleID:          3,
			IsEmailVerified: true,
		})

	if user.ID == 0 {
		db.Where("email = ?", user.Email).First(&user)
	}
	services.SetUserOnline(user.ID)
	services.ActivityLog(c, 17, 2, user.ID, &user.ID)

	jwtWrapper := services.JwtWrapper{
		SecretKey:       os.Getenv("JWT_SECRET_KEY"),
		Issuer:          "AuthService",
		ExpirationHours: 24,
	}

	signedToken, err := jwtWrapper.GenerateToken(user.ID, user.UserName, user.Email, user.RoleID, user.AcceptPolicy)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "error signing token"})
		return
	}
	DOMAIN := os.Getenv("DOMAIN")

	// ส่ง redirect ไป frontend พร้อม token
	redirectURL := fmt.Sprintf("%s/login-success?token=%s", DOMAIN, url.QueryEscape(signedToken))
	c.Redirect(http.StatusFound, redirectURL)
}
