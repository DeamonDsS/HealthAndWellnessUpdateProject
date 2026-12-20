package access

import "gorm.io/gorm"

// PublicUser ใช้กับ Preload("User", access.PublicUser) กัน email/token รั่ว
func PublicUser(tx *gorm.DB) *gorm.DB {
	return tx.Select("id", "user_name", "avatar_url", "is_email_verified")
}

// AdminUser ใช้กับหน้า admin เท่านั้น เห็น email ได้ แต่ไม่มี password/token
func AdminUser(tx *gorm.DB) *gorm.DB {
	return tx.Select("id", "user_name", "email", "avatar_url", "is_email_verified")
}