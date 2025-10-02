package services

import (
	"errors"
	"time"

	jwt "github.com/dgrijalva/jwt-go"
)

// JwtWrapper กำหนดคอนฟิกสำหรับการสร้างและตรวจสอบ JWT
type JwtWrapper struct {
	SecretKey       string
	Issuer          string
	ExpirationHours int64
}

// JwtClaim ขยายมาตรฐาน claims ให้มีทั้ง UserID และ Email
type JwtClaim struct {
	UserID       uint   `json:"user_id"`
	UserName     string `json:"username"`
	Email        string `json:"email"`
	RoleID       uint   `json:"role_id"`
	AcceptPolicy bool   `json:"accept_policy"`
	jwt.StandardClaims
}

// GenerateToken สร้าง JWT พร้อมใส่ userID และ email ลงใน claims
func (j *JwtWrapper) GenerateToken(userID uint, userName string, email string, roleID uint, acceptPolicy bool) (string, error) {
	claims := JwtClaim{
		UserID:       userID,
		UserName:     userName,
		Email:        email,
		RoleID:       roleID,
		AcceptPolicy: acceptPolicy,
		StandardClaims: jwt.StandardClaims{
			ExpiresAt: time.Now().Add(time.Hour * time.Duration(j.ExpirationHours)).Unix(),
			Issuer:    j.Issuer,
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	signedToken, err := token.SignedString([]byte(j.SecretKey))
	if err != nil {
		return "", err
	}
	return signedToken, nil
}

// ValidateToken ตรวจสอบและคืน claims ของ JWT
func (j *JwtWrapper) ValidateToken(signedToken string) (*JwtClaim, error) {
	parsedToken, err := jwt.ParseWithClaims(
		signedToken,
		&JwtClaim{},
		func(token *jwt.Token) (interface{}, error) {
			return []byte(j.SecretKey), nil
		},
	)
	if err != nil {
		return nil, err
	}

	claims, ok := parsedToken.Claims.(*JwtClaim)
	if !ok {
		return nil, errors.New("couldn't parse claims")
	}
	if claims.ExpiresAt < time.Now().Unix() {
		return nil, errors.New("JWT token has expired")
	}

	return claims, nil
}
