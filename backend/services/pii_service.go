// File: backend/services/pii_service.go
package services

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"log"
	"os"
	"regexp"
	"strings"

	"github.com/google/uuid"
	"github.com/healthy/entity"
	"gorm.io/gorm"
)

// --- ตัวแปรระดับ Package ---

// กุญแจสำหรับเข้ารหัส, ดึงมาจาก Environment Variable
// **สำคัญ:** กุญแจต้องมีขนาด 32 bytes (32 ตัวอักษร) สำหรับ AES-256
var encryptionKey []byte

// รูปแบบ Regex สำหรับตรวจจับข้อมูลส่วนบุคคล (PII)
var piiPatterns = map[string]*regexp.Regexp{
	// ===== ข้อมูลประจำตัว =====
	"NATIONAL_ID":     regexp.MustCompile(`\b\d{13}\b`),                                    // เลขบัตรประชาชน 13 หลัก
	"PASSPORT":        regexp.MustCompile(`\b[A-Z]{1,2}\d{6,7}\b`),                        // หนังสือเดินทาง (A1234567, AB123456)
	"DRIVER_LICENSE":  regexp.MustCompile(`\b\d{8}\b`),                                    // ใบขับขี่ 8 หลัก

	// ===== ข้อมูลการติดต่อ =====
	"PHONE":           regexp.MustCompile(`\b0\d{8,9}\b`),                                 // เบอร์โทร 09-10 หลัก
	"PHONE_WITH_DASH": regexp.MustCompile(`\b0\d{1}-\d{3}-\d{4}\b`),                      // เบอร์โทรแบบมี - (02-123-4567)
	"MOBILE":          regexp.MustCompile(`\b0[6-9]\d{8}\b`),                             // เบอร์มือถือ (06x, 08x, 09x)
	"EMAIL":           regexp.MustCompile(`\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b`), // อีเมล
	
	// ===== ข้อมูลการเงิน =====
	"CREDIT_CARD":     regexp.MustCompile(`\b(?:\d{4}[-\s]?){3}\d{4}\b`),                 // บัตรเครดิต 16 หลัก
	"BANK_ACCOUNT":    regexp.MustCompile(`\b\d{10,12}\b`),                               // เลขบัญชีธนาคาร 10-12 หลัก
	"THAI_BANK_ACCOUNT": regexp.MustCompile(`\b\d{3}-\d{1}-\d{5}-\d{1}\b`),              // เลขบัญชีไทยแบบมี - (123-4-56789-0)
	
	// ===== ข้อมูลสุขภาพ =====
	"HOSPITAL_NUMBER": regexp.MustCompile(`\bHN\d{6,8}\b`),                               // เลข HN โรงพยาบาล
	"SOCIAL_SECURITY": regexp.MustCompile(`\b\d{10}\b`),                                  // เลขประกันสังคม
	
	// ===== ข้อมูลที่อยู่ =====
	"POSTAL_CODE":     regexp.MustCompile(`\b\d{5}\b`),                                   // รหัสไปรษณีย์
	"ADDRESS_NUMBER":  regexp.MustCompile(`\b\d+/\d+\b`),                                 // เลขที่บ้าน (123/45)
	
	// ===== ข้อมูลการศึกษา/การทำงาน =====
	"STUDENT_ID":      regexp.MustCompile(`\bB6[0-9]{6}\b`),                                // รหัสนักเรียน/นักศึกษา
	"EMPLOYEE_ID":     regexp.MustCompile(`\bEMP\d{4,6}\b`),                              // รหัสพนักงาน
	"TAX_ID":          regexp.MustCompile(`\b\d{13}\b`),                                  // เลขประจำตัวผู้เสียภาษี (เหมือนบัตรประชาชน)
	
	// ===== ข้อมูลยานพาหนะ =====
	"LICENSE_PLATE":   regexp.MustCompile(`\b[ก-ฮ]{1,2}\s?\d{1,4}\s?[ก-ฮ]?\b`),          // ทะเบียนรถ (กข 1234, 1กข2345)
	"VIN":             regexp.MustCompile(`\b[A-HJ-NPR-Z0-9]{17}\b`),                     // Vehicle Identification Number
	
	// ===== ข้อมูลสำคัญอื่นๆ =====
	"IP_ADDRESS":      regexp.MustCompile(`\b(?:\d{1,3}\.){3}\d{1,3}\b`),                // IP Address
	"MAC_ADDRESS":     regexp.MustCompile(`\b[0-9A-Fa-f]{2}[:-][0-9A-Fa-f]{2}[:-][0-9A-Fa-f]{2}[:-][0-9A-Fa-f]{2}[:-][0-9A-Fa-f]{2}[:-][0-9A-Fa-f]{2}\b`), // MAC Address
	"BITCOIN_ADDRESS": regexp.MustCompile(`\b[13][a-km-zA-HJ-NP-Z1-9]{25,34}\b`),        // Bitcoin Address
	
	// ===== วันที่และเวลา =====
	"THAI_DATE":       regexp.MustCompile(`\b\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4}\b`),   // วันที่ (dd/mm/yyyy)
	"BIRTH_DATE":      regexp.MustCompile(`\b(0[1-9]|[12][0-9]|3[01])[\/\-\.](0[1-9]|1[0-2])[\/\-\.]\d{4}\b`), // วันเกิด
	
	// ===== ข้อมูลสำคัญทางการแพทย์ =====
	"BLOOD_TYPE":      regexp.MustCompile(`\b(A|B|AB|O)[+-]\b`),                          // หมู่เลือด
	"HEIGHT_CM":       regexp.MustCompile(`\b\d{2,3}\s?cm\b`),                            // ส่วนสูง
	"WEIGHT_KG":       regexp.MustCompile(`\b\d{2,3}\s?kg\b`),                            // น้ำหนัก
	
	// ===== URL และลิงก์ =====
	"URL":             regexp.MustCompile(`\bhttps?://[^\s]+\b`),                         // URL
	"SOCIAL_MEDIA":    regexp.MustCompile(`\b@[A-Za-z0-9_]+\b`),                          // Social media handle
	
	// ===== ข้อมูลการเงินขั้นสูง =====
	"SWIFT_CODE":      regexp.MustCompile(`\b[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?\b`),      // SWIFT Code
	"IBAN":            regexp.MustCompile(`\b[A-Z]{2}\d{2}[A-Z0-9]{4}\d{7}([A-Z0-9]?){0,16}\b`), // IBAN
	
	// ===== รูปแบบเอกสารสำคัญ =====
	"VISA_NUMBER":     regexp.MustCompile(`\b[0-9]{8,12}\b`),                            // เลขวีซ่า
	"WORK_PERMIT":     regexp.MustCompile(`\bWP[0-9]{6,8}\b`),                           // ใบอนุญาตทำงาน
	
	// ===== รหัสประจำตัวองค์กร =====	
	"COMPANY_ID":      regexp.MustCompile(`\b\d{13}\b`),                                 // เลขประจำตัวบริษัท
	"VAT_NUMBER":      regexp.MustCompile(`\b\d{13}\b`),                                 // เลขประจำตัวผู้เสียภาษี
	
	// ===== ข้อมูลทางการแพทย์เพิ่มเติม =====
	"MEDICAL_LICENSE": regexp.MustCompile(`\bMD[0-9]{4,6}\b`),                           // ใบอนุญาตแพทย์
	"NURSE_LICENSE":   regexp.MustCompile(`\bRN[0-9]{4,6}\b`),                           // ใบอนุญาตพยาบาล
	"DRUG_LICENSE":    regexp.MustCompile(`\bPh[0-9]{4,6}\b`),                           // ใบอนุญาตเภสัชกร
}

// --- ฟังก์ชันสำหรับ khởi tạo ---

// InitPIIService ใช้สำหรับตรวจสอบและตั้งค่ากุญแจเข้ารหัสเมื่อโปรแกรมเริ่มทำงาน
func InitPIIService() {
	key := os.Getenv("ENCRYPTION_KEY")
	if len(key) != 32 {
		log.Fatalf("FATAL ERROR: ENCRYPTION_KEY must be 32 bytes long for AES-256. Current length is %d.", len(key))
	}
	encryptionKey = []byte(key)
	log.Println("✅ PII Service initialized successfully.")
}

// --- ฟังก์ชันหลักที่ Controller จะเรียกใช้ ---

// DetectAndEncryptPII คือฟังก์ชันหลักที่ใช้สแกนข้อความ, เข้ารหัสข้อมูลที่เจอ,
// บันทึกลงฐานข้อมูล, และแทนที่ข้อมูลเดิมด้วย Token
func DetectAndEncryptPII(db *gorm.DB, messageContent string, messageID uint) (string, error) {
	processedContent := messageContent
	var replacements = make(map[string]string)

	for piiType, pattern := range piiPatterns {
		// ใช้ FindAllString เพื่อหาข้อมูลที่ตรงตามรูปแบบทั้งหมดในข้อความ
		matches := pattern.FindAllString(messageContent, -1)
		for _, match := range matches {
			// ป้องกันการประมวลผลซ้ำซ้อน
			if _, exists := replacements[match]; exists {
				continue
			}

			// 1. เข้ารหัสข้อมูลที่เจอ
			encryptedData, err := encrypt(match)
			if err != nil {
				log.Printf("WARNING: Failed to encrypt PII ('%s') for message %d: %v", match, messageID, err)
				continue // ทำงานต่อไปแม้จะเข้ารหัสไม่ได้
			}

			// 2. สร้าง Token ที่ไม่ซ้ำกัน (ใช้ 8 ตัวแรกของ UUID)
			token := uuid.New().String()[:8]

			// 3. เตรียมข้อมูลสำหรับบันทึกลงตาราง encrypted_pii
			piiRecord := entity.EncryptedPII{
				Token:         token,
				EncryptedData: encryptedData,
				PIIType:       piiType,
				ChatMessageID: messageID,
			}
			if err := db.Create(&piiRecord).Error; err != nil {
				log.Printf("WARNING: Failed to save encrypted PII record for message %d: %v", messageID, err)
				continue // ทำงานต่อไปแม้จะบันทึกไม่ได้
			}

			// 4. สร้าง Token รูปแบบเต็มสำหรับแทนที่ในข้อความ
			fullToken := fmt.Sprintf("{{PII:%s:%s}}", piiType, token)
			replacements[match] = fullToken
		}
	}

	// 5. แทนที่ข้อมูลจริงด้วย Token ในข้อความ
	for original, token := range replacements {
		processedContent = strings.ReplaceAll(processedContent, original, token)
	}

	return processedContent, nil
}

// DecryptPIIForUser คือฟังก์ชันที่ใช้ถอดรหัส Token ในข้อความกลับเป็นข้อมูลจริง
// สำหรับให้เจ้าของข้อความเห็น
func DecryptPIIForUser(db *gorm.DB, content string) (string, error) {
	// รูปแบบสำหรับหา Token: {{PII:TYPE:TOKEN}}
	tokenPattern := regexp.MustCompile(`\{\{PII:(\w+):(\w{8})\}\}`)
	
	// ถ้าไม่เจอ Token เลย ก็คืนค่าเดิมไปเลยเพื่อประสิทธิภาพ
	if !tokenPattern.MatchString(content) {
		return content, nil
	}

	matches := tokenPattern.FindAllStringSubmatch(content, -1)
	decryptedContent := content

	for _, match := range matches {
		fullToken := match[0] // e.g., {{PII:NATIONAL_ID:xyz789}}
		token := match[2]     // e.g., xyz789

		var piiRecord entity.EncryptedPII
		if err := db.Where("token = ?", token).First(&piiRecord).Error; err != nil {
			// ถ้าหา Token ไม่เจอใน DB ก็ไม่ต้องทำอะไร แสดง Token ไปตรงๆ เพื่อให้ Debug ได้
			log.Printf("WARNING: PII token '%s' not found in database.", token)
			continue
		}

		decryptedData, err := decrypt(piiRecord.EncryptedData)
		if err != nil {
			// ถ้าถอดรหัสไม่ได้ ให้แสดงเป็นข้อความแจ้งข้อผิดพลาดแทน
			log.Printf("ERROR: Failed to decrypt data for token '%s': %v", token, err)
			decryptedContent = strings.Replace(decryptedContent, fullToken, "[Decryption Error]", 1)
			continue
		}

		// แทนที่ Token ด้วยข้อมูลที่ถอดรหัสแล้ว
		decryptedContent = strings.Replace(decryptedContent, fullToken, decryptedData, 1)
	}

	return decryptedContent, nil
}

// MaskPIIForAdmin คือฟังก์ชันที่ใช้เปลี่ยน Token ให้เป็นข้อความที่ปกปิด
// สำหรับให้แอดมินเห็นใน Dashboard
func MaskPIIForAdmin(content string) string {
	tokenPattern := regexp.MustCompile(`\{\{PII:(\w+):(\w{8})\}\}`)
	
	// ถ้าไม่เจอ Token เลย ก็คืนค่าเดิม
	if !tokenPattern.MatchString(content) {
		return content
	}
	
	// แทนที่ Token ด้วยรูปแบบที่ปกปิด
	maskedContent := tokenPattern.ReplaceAllStringFunc(content, func(s string) string {
		parts := tokenPattern.FindStringSubmatch(s)
		if len(parts) < 2 {
			return "[Invalid PII Token]"
		}
		piiType := parts[1]
		
		switch piiType {
		case "NATIONAL_ID":
			return "[เลขบัตรประชาชน]"
		case "PHONE":
			return "[เบอร์โทรศัพท์]"
		default:
			return "[ข้อมูลส่วนบุคคล]"
		}
	})

	return maskedContent
}


// --- Helper functions for AES-256 encryption/decryption ---

// encrypt เข้ารหัสข้อความด้วย AES-256 GCM
func encrypt(stringToEncrypt string) (string, error) {
	plaintext := []byte(stringToEncrypt)

	block, err := aes.NewCipher(encryptionKey)
	if err != nil {
		return "", err
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}

	nonce := make([]byte, gcm.NonceSize())
	if _, err = io.ReadFull(rand.Reader, nonce); err != nil {
		return "", err
	}

	ciphertext := gcm.Seal(nonce, nonce, plaintext, nil)
	return hex.EncodeToString(ciphertext), nil
}

// decrypt ถอดรหัสข้อความด้วย AES-256 GCM
func decrypt(encryptedString string) (string, error) {
	ciphertext, err := hex.DecodeString(encryptedString)
	if err != nil {
		return "", err
	}

	block, err := aes.NewCipher(encryptionKey)
	if err != nil {
		return "", err
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}

	nonceSize := gcm.NonceSize()
	if len(ciphertext) < nonceSize {
		return "", errors.New("ciphertext too short")
	}

	nonce, ciphertext := ciphertext[:nonceSize], ciphertext[nonceSize:]
	plaintext, err := gcm.Open(nil, nonce, ciphertext, nil)
	if err != nil {
		return "", err
	}

	return string(plaintext), nil
}
