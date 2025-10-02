package users

import (
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/smtp"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/joho/godotenv"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
)

type (
	Authen struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}

	signUp struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Password string `json:"password"`
		RoleID   uint   `json:"role_id"`
	}
)

func SignUp(c *gin.Context) {
	var payload signUp

	domain := os.Getenv("DOMAIN")
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	db := config.DB()
	var userCheck entity.User

	result := db.Where("email = ?", payload.Email).First(&userCheck)
	if result.Error != nil && !errors.Is(result.Error, gorm.ErrRecordNotFound) {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	if userCheck.ID != 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "Email is already registered"})
		return
	}

	hashedPassword, _ := config.HashPassword(payload.Password)
	verificationToken := uuid.New().String()

	user := entity.User{
		UserName:          payload.Name,
		Email:             payload.Email,
		Password:          hashedPassword,
		RoleID:            3,
		IsEmailVerified:   false,
		VerificationToken: &verificationToken,
	}

	if err := db.Create(&user).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	verifyLink := domain + "/verify?token=" + verificationToken
	go sendVerificationEmail(user.Email, verifyLink)

	c.JSON(http.StatusCreated, gin.H{"message": "Sign-up successful. Please check your email to verify your account."})
}

func SignIn(c *gin.Context) {
	var payload Authen
	var user entity.User

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลที่ส่งมาไม่ถูกต้อง: " + err.Error()})
		return
	}

	if err := config.DB().Where("email = ?", payload.Email).First(&user).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ไม่พบผู้ใช้งานที่มีอีเมลนี้ในระบบ"})
		return
	}

	if !user.IsEmailVerified {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ"})
		return
	}

	err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(payload.Password))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "รหัสผ่านไม่ถูกต้อง"})
		return
	}

	jwtWrapper := services.JwtWrapper{
		SecretKey:       os.Getenv("JWT_SECRET_KEY"),
		Issuer:          "AuthService",
		ExpirationHours: 24,
	}

	signedToken, err := jwtWrapper.GenerateToken(user.ID, user.UserName, user.Email, user.RoleID,user.AcceptPolicy)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "เกิดข้อผิดพลาดในการสร้างโทเคน"})
		return
	}

	// ตั้งค่าสถานะเป็น Online
	services.SetUserOnline(user.ID)
	services.ActivityLog(c, 17, 2, user.ID, &user.ID)


	c.JSON(http.StatusOK, gin.H{
		"user_id":      user.ID,
		"email":        user.Email,
		"role":         user.RoleID,
		"access_token": signedToken,
		"accept_policy": user.AcceptPolicy,
		"message":      "เข้าสู่ระบบสำเร็จ",
	})
}

func AcceptPolicy(c *gin.Context) {
	claims := c.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID
	db := config.DB()
	var user entity.User

	// ค้นหาผู้ใช้จาก ID
	if err := db.First(&user, userID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// อัปเดตฟิลด์ AcceptPolicy เป็น true
	if err := db.Model(&user).Update("accept_policy", true).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update policy status"})
		return
	}

	// ออก token ใหม่หลังจากอัปเดต
	jwtWrapper := services.JwtWrapper{
		SecretKey:       os.Getenv("JWT_SECRET_KEY"),
		Issuer:          "AuthService",
		ExpirationHours: 24,
	}

	signedToken, err := jwtWrapper.GenerateToken(user.ID, user.UserName, user.Email, user.RoleID, true)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate new token"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":       "Policy accepted successfully",
		"access_token":  signedToken,
		"accept_policy": true,
	})
}


func VerifyEmail(c *gin.Context) {
	token := c.Query("token")

	var user entity.User
	if err := config.DB().Where("verification_token = ?", token).First(&user).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid or expired token"})
		return
	}

	// ตั้งค่า IsEmailVerified ให้เป็น true ทันที
	user.IsEmailVerified = true
	config.DB().Save(&user)

	// สร้าง Goroutine เพื่อหน่วงเวลา 10 นาที และเซ็ต VerificationToken เป็น nil
	go func() {
		// หน่วงเวลา 10 นาที
		time.Sleep(3 * time.Minute)

		// หลังจากนั้นเซ็ต VerificationToken เป็น nil
		user.VerificationToken = nil
		config.DB().Save(&user)
	}()

	c.JSON(http.StatusOK, gin.H{
		"message":         "Email verified successfully",
		"isEmailVerified": user.IsEmailVerified,
	})
}

func sendVerificationEmail(toEmail string, verifyLink string) {

	// โหลดค่าจากไฟล์ .env
	if err := godotenv.Load(); err != nil {
		panic("Error loading .env file")
	}

	// อ่านค่าจากไฟล์ .env
	sender_email := os.Getenv("SENDER_EMAIL")
	password_sender_email := os.Getenv("PASSWORD_SENDER_EMAIL")
	from := sender_email
	password := password_sender_email

	msg := fmt.Sprintf("Subject: Verify your email address\n"+
		"From: Best Team <%s>\n"+
		"To: %s\n"+
		"Content-Type: text/html; charset=UTF-8\n\n"+
		"<html>\n"+
		"<body>\n"+
		"  <p>Hi there,</p>\n"+
		"  <p>Thanks for signing up for Best Healthy. Please click the button below to verify your email address:</p>\n"+
		"  <a href='%s' style='background-color: #4CAF50; color: white; padding: 15px 32px; text-align: center; text-decoration: none; display: inline-block; border-radius: 4px;'>Verify Your Email</a>\n"+
		"  <p>If you didn’t request this, you can ignore this email.</p>\n"+
		"  <p>– The Best Team</p>\n"+
		"</body>\n"+
		"</html>", from, toEmail, verifyLink)

	err := smtp.SendMail("smtp.gmail.com:587",
		smtp.PlainAuth("", from, password, "smtp.gmail.com"),
		from, []string{toEmail}, []byte(msg))

	if err != nil {
		log.Println("Failed to send verification email:", err)
	}
}

func ForgotPassword(c *gin.Context) {
	var request struct {
		Email string `json:"email" binding:"required,email"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	db := config.DB()
	var user entity.User

	if err := db.Where("email = ?", request.Email).First(&user).Error; err != nil {
		// For security reasons, don't reveal whether the email exists in the database
		c.JSON(http.StatusOK, gin.H{"message": "If your email is registered, you will receive a password reset link"})
		return
	}


	resetToken := uuid.New().String()
	user.ResetPasswordToken = &resetToken
	db.Save(&user)

	domain := os.Getenv("DOMAIN")
	resetLink := domain + "/reset-password?token=" + resetToken
	go sendResetPasswordEmail(user.Email, resetLink)

	c.JSON(http.StatusOK, gin.H{"message": "If your email is registered, you will receive a password reset link"})
}

func ResetPassword(c *gin.Context) {
	var request struct {
		Token       string `json:"token" binding:"required"`
		NewPassword string `json:"new_password" binding:"required,min=8"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	db := config.DB()
	var user entity.User

	if err := db.Where("reset_password_token = ?", request.Token).First(&user).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid or expired token"})
		return
	}

	hashedPassword, err := config.HashPassword(request.NewPassword)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
		return
	}
	
	user.Password = hashedPassword
	user.ResetPasswordToken = nil

	if err := db.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update password"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Password has been reset successfully"})
}

func sendResetPasswordEmail(toEmail string, resetLink string) {
	// Load environment variables if not already loaded
	if err := godotenv.Load(); err != nil {
		log.Println("Warning: Error loading .env file:", err)
	}

	sender := os.Getenv("SENDER_EMAIL")
	password := os.Getenv("PASSWORD_SENDER_EMAIL")
	
	if sender == "" || password == "" {
		log.Println("Email credentials not found in environment variables")
		return
	}

	htmlBody := `
	<html>
	<body style="font-family: Arial, sans-serif; line-height: 1.6;">
		<div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
			<div style="text-align: center; margin-bottom: 20px;">
				<h2 style="color: #333;">Password Reset Request</h2>
			</div>
			<p>Hello,</p>
			<p>We received a request to reset your password. Click the button below to create a new password:</p>
			<div style="text-align: center; margin: 25px 0;">
				<a href="%s" style="background-color: #f44336; color: white; padding: 12px 25px; text-align: center; text-decoration: none; display: inline-block; border-radius: 4px; font-weight: bold;">Reset Password</a>
			</div>
			<p>This link will expire in 30 minutes.</p>
			<p>If you didn't request a password reset, please ignore this email or contact support if you have concerns.</p>
			<p>– The Best Team</p>
		</div>
	</body>
	</html>`

	msg := fmt.Sprintf("Subject: Reset Your Password\n"+
		"From: Best Team <%s>\n"+
		"To: %s\n"+
		"Content-Type: text/html; charset=UTF-8\n\n"+
		htmlBody, sender, toEmail, resetLink)

	err := smtp.SendMail("smtp.gmail.com:587",
		smtp.PlainAuth("", sender, password, "smtp.gmail.com"),
		sender, []string{toEmail}, []byte(msg))

	if err != nil {
		log.Println("Failed to send reset email:", err)
	} else {
		log.Println("Password reset email sent successfully to:", toEmail)
	}
}



func Logout(c *gin.Context) {
	var payload UserUpdatePayload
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

	// อัปเดตฟิลด์ที่อนุญาต

	user.IsOnline = payload.IsOnline

	if err := db.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user"})
		return
	}
	services.ActivityLog(c, 18, 2, user.ID,&user.ID)

	c.JSON(http.StatusOK, gin.H{"message": "User updated successfully"})
}
