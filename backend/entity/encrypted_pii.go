// entity/encrypted_pii.go
package entity

import "gorm.io/gorm"

type EncryptedPII struct {
    gorm.Model
    Token           string `gorm:"type:varchar(50);uniqueIndex;not null"`
    EncryptedData   string `gorm:"type:text;not null"`
    PIIType         string `gorm:"type:varchar(50);not null"` // e.g., NATIONAL_ID, PHONE
    ChatMessageID   uint   `gorm:"not null"`
}
