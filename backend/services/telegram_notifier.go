package services

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"strings"
	"sync"
	"time"
)

// TelegramNotifier คือ Struct ที่เก็บข้อมูลบอทของเรา
type TelegramNotifier struct {
    BotToken string
    ChatIDs  []string
}

// NewTelegramNotifier คือฟังก์ชันสำหรับสร้าง Notifier
func NewTelegramNotifier(botToken string, chatIDs []string) *TelegramNotifier {
    var validIDs []string
    for _, id := range chatIDs {
        if strings.TrimSpace(id) != "" {
            validIDs = append(validIDs, strings.TrimSpace(id))
        }
    }
    return &TelegramNotifier{
        BotToken: botToken,
        ChatIDs:  validIDs,
    }
}

// SendCriticalNotification คือฟังก์ชันหลักที่ใช้ส่งข้อความแจ้งเตือน
func (tn *TelegramNotifier) SendCriticalNotification(sessionID uint, reason string, userQuestion string) {
    if len(tn.ChatIDs) == 0 {
        log.Println("[Telegram] No chat IDs configured, skipping notification")
        return
    }

     displayQuestion := userQuestion
    if len(displayQuestion) > 150 {
        displayQuestion = displayQuestion[:147] + "..."
    }

    // สร้างข้อความที่จะส่ง - ใช้ฟังก์ชัน escape ที่แก้ไขแล้ว
    message := fmt.Sprintf(
        "🚨 *แจ้งเตือนเคสวิกฤต \\(Critical Case Alert\\)* 🚨\n\n"+
            "*Session ID:* `%d`\n"+
            "*เหตุผล:* %s\n"+
            "*ข้อความผู้ใช้:* _%s_\n"+ 
            "*เวลา:* %s\n\n"+
            "กรุณาตรวจสอบที่ Admin Dashboard โดยด่วน\\!",
        sessionID,
        escapeMarkdownV2(reason),
         escapeMarkdownV2(displayQuestion),
        escapeMarkdownV2(time.Now().Format("02/01/2006 15:04:05")),
    )

    log.Printf("[Telegram] Sending critical notification for Session ID %d to %d target(s)", sessionID, len(tn.ChatIDs))
    tn.sendToAllChats(message)
}

// SendAdminNotification ส่งแจ้งเตือนเมื่อผู้ใช้ส่งข้อความให้แอดมิน
func (tn *TelegramNotifier) SendAdminNotification(sessionID uint, userID uint, userMessage string) {
    if len(tn.ChatIDs) == 0 {
        log.Println("[Telegram] No chat IDs configured, skipping admin notification")
        return
    }

    // ตัดข้อความให้สั้นลงถ้ายาวเกินไป
    displayMessage := userMessage
    if len(displayMessage) > 200 {
        displayMessage = displayMessage[:197] + "..."
    }

    message := fmt.Sprintf(
        "👨‍💼 *แจ้งเตือนแอดมิน \\(Admin Alert\\)*\n\n"+
            "*Session ID:* `%d`\n"+
            "*User ID:* `%d`\n"+
            "*ข้อความ:* %s\n"+
            "*เวลา:* %s\n\n"+
            "ผู้ใช้รอการตอบกลับจากเจ้าหน้าที่",
        sessionID,
        userID,
        escapeMarkdownV2(displayMessage),
        escapeMarkdownV2(time.Now().Format("02/01/2006 15:04:05")),
    )

    log.Printf("[Telegram] Sending admin notification for Session ID %d (User ID %d)", sessionID, userID)
    tn.sendToAllChats(message)
}

// SendNotification ส่งข้อความแจ้งเตือนทั่วไป (เพิ่มเพื่อความเข้ากันได้)
func (tn *TelegramNotifier) SendNotification(message string) {
    if len(tn.ChatIDs) == 0 {
        log.Println("[Telegram] No chat IDs configured, skipping notification")
        return
    }

    formattedMessage := fmt.Sprintf(
        "📢 *แจ้งเตือนระบบ \\(System Notification\\)*\n\n"+
            "%s\n\n"+
            "*เวลา:* %s",
        escapeMarkdownV2(message),
        escapeMarkdownV2(time.Now().Format("02/01/2006 15:04:05")),
    )

    log.Printf("[Telegram] Sending general notification")
    tn.sendToAllChats(formattedMessage)
}

// SendEmergencyNotification ส่งแจ้งเตือนเคสฉุกเฉิน
func (tn *TelegramNotifier) SendEmergencyNotification(sessionID uint, userID uint, emergencyDetails string) {
    if len(tn.ChatIDs) == 0 {
        log.Println("[Telegram] No chat IDs configured, skipping emergency notification")
        return
    }

    message := fmt.Sprintf(
        "🆘 *เตือนภัยฉุกเฉิน \\(EMERGENCY ALERT\\)* 🆘\n\n"+
            "*Session ID:* `%d`\n"+
            "*User ID:* `%d`\n"+
            "*รายละเอียด:* %s\n"+
            "*เวลา:* %s\n\n"+
            "⚠️ *ต้องการการดำเนินการทันที* ⚠️\n"+
            "ผู้ใช้อาจต้องการความช่วยเหลือเร่งด่วน",
        sessionID,
        userID,
        escapeMarkdownV2(emergencyDetails),
        escapeMarkdownV2(time.Now().Format("02/01/2006 15:04:05")),
    )

    log.Printf("[Telegram] Sending emergency notification for Session ID %d (User ID %d)", sessionID, userID)
    tn.sendToAllChats(message)
}

// SendHealthStatusAlert ส่งแจ้งเตือนเมื่อสถานะสุขภาพเปลี่ยนแปลง
func (tn *TelegramNotifier) SendHealthStatusAlert(sessionID uint, userID uint, healthStatus, previousStatus string, score int) {
    if len(tn.ChatIDs) == 0 {
        log.Println("[Telegram] No chat IDs configured, skipping health status alert")
        return
    }

    statusEmoji := "🟢"
    if healthStatus == "Yellow" {
        statusEmoji = "🟡"
    } else if healthStatus == "Red" {
        statusEmoji = "🔴"
    }

    message := fmt.Sprintf(
        "%s *การเปลี่ยนแปลงสถานะสุขภาพ*\n\n"+
            "*Session ID:* `%d`\n"+
            "*User ID:* `%d`\n"+
            "*สถานะ:* %s → %s\n"+
            "*คะแนน:* `%d`\n"+
            "*เวลา:* %s",
        statusEmoji,
        sessionID,
        userID,
        escapeMarkdownV2(previousStatus),
        escapeMarkdownV2(healthStatus),
        score,
        escapeMarkdownV2(time.Now().Format("02/01/2006 15:04:05")),
    )

    log.Printf("[Telegram] Sending health status alert for Session ID %d (User ID %d): %s", sessionID, userID, healthStatus)
    tn.sendToAllChats(message)
}

// SendSystemAlert ส่งแจ้งเตือนระบบ
func (tn *TelegramNotifier) SendSystemAlert(alertType, message string) {
    if len(tn.ChatIDs) == 0 {
        log.Println("[Telegram] No chat IDs configured, skipping system alert")
        return
    }

    formattedMessage := fmt.Sprintf(
        "🖥️ *แจ้งเตือนระบบ: %s*\n\n"+
            "*ข้อความ:* %s\n"+
            "*เวลา:* %s",
        escapeMarkdownV2(alertType),
        escapeMarkdownV2(message),
        escapeMarkdownV2(time.Now().Format("02/01/2006 15:04:05")),
    )

    log.Printf("[Telegram] Sending system alert: %s", alertType)
    tn.sendToAllChats(formattedMessage)
}

// sendToAllChats ส่งข้อความไปยังทุก chat ID พร้อมกัน
func (tn *TelegramNotifier) sendToAllChats(message string) {
    var wg sync.WaitGroup
    successCount := 0
    var mu sync.Mutex

    for _, chatID := range tn.ChatIDs {
        wg.Add(1)
        go func(id string) {
            defer wg.Done()
            if tn.sendMessageToID(id, message) {
                mu.Lock()
                successCount++
                mu.Unlock()
            }
        }(chatID)
    }
    wg.Wait()
    
    log.Printf("[Telegram] Message sent: %d/%d targets successful", successCount, len(tn.ChatIDs))
}

func (tn *TelegramNotifier) sendMessageToID(chatID, message string) bool {
    apiURL := fmt.Sprintf("https://api.telegram.org/bot%s/sendMessage", tn.BotToken)
    
    requestBody, err := json.Marshal(map[string]interface{}{
        "chat_id":    chatID,
        "text":       message,
        "parse_mode": "MarkdownV2",
    })
    if err != nil {
        log.Printf("[Telegram ERROR] Failed to marshal request for Chat ID %s: %v", chatID, err)
        return false
    }

    // ส่งคำขอ
    resp, err := http.Post(apiURL, "application/json", bytes.NewBuffer(requestBody))
    if err != nil {
        log.Printf("[Telegram ERROR] Failed to send request to Chat ID %s: %v", chatID, err)
        return false
    }
    defer resp.Body.Close()

    // อ่าน response body
    bodyBytes, err := io.ReadAll(resp.Body)
    if err != nil {
        log.Printf("[Telegram ERROR] Failed to read response for Chat ID %s: %v", chatID, err)
        return false
    }

    // ตรวจสอบ status code
    if resp.StatusCode != http.StatusOK {
        log.Printf("[Telegram FAILED] Chat ID %s - Status: %s", chatID, resp.Status)
        log.Printf("[Telegram FAILED] Response: %s", string(bodyBytes))
        return false
    }

    // ตรวจสอบ response จาก Telegram API
    var telegramResp map[string]interface{}
    if err := json.Unmarshal(bodyBytes, &telegramResp); err != nil {
        log.Printf("[Telegram ERROR] Failed to parse response for Chat ID %s: %v", chatID, err)
        return false
    }

    if ok, exists := telegramResp["ok"].(bool); !exists || !ok {
        log.Printf("[Telegram FAILED] Chat ID %s - Telegram API returned error: %s", 
            chatID, string(bodyBytes))
        return false
    }

    log.Printf("[Telegram SUCCESS] Message sent to Chat ID %s", chatID)
    return true
}



// escapeMarkdownV2 - ฟังก์ชันที่แก้ไขแล้วสำหรับ escape ตัวอักษรพิเศษใน MarkdownV2
func escapeMarkdownV2(text string) string {
    // รายการตัวอักษรที่ต้อง escape ใน MarkdownV2 (ครบถ้วนตาม Telegram Bot API)
    replacer := strings.NewReplacer(
        "_", "\\_",   // underscore
        "*", "\\*",   // asterisk  
        "[", "\\[",   // left square bracket
        "]", "\\]",   // right square bracket
        "(", "\\(",   // left parenthesis
        ")", "\\)",   // right parenthesis
        "~", "\\~",   // tilde
        "`", "\\`",   // backtick
        ">", "\\>",   // greater than
        "#", "\\#",   // hash
        "+", "\\+",   // plus
        "-", "\\-",   // minus/hyphen
        "=", "\\=",   // equals
        "|", "\\|",   // pipe
        "{", "\\{",   // left curly brace
        "}", "\\}",   // right curly brace
        ".", "\\.",   // period
        "!", "\\!",   // exclamation mark
    )
    return replacer.Replace(text)
}

// SendTestNotification - ฟังก์ชันสำหรับทดสอบการส่งข้อความ
func (tn *TelegramNotifier) SendTestNotification() {
    if len(tn.ChatIDs) == 0 {
        log.Println("[Telegram] No chat IDs configured for testing")
        return
    }

    message := fmt.Sprintf(
        "🧪 *ทดสอบการแจ้งเตือน \\(Test Notification\\)*\n\n"+
            "*เวลา:* %s\n"+
            "*สถานะ:* ระบบทำงานปกติ\n\n"+
            "นี่คือข้อความทดสอบจากระบบ Health\\&Wellness",
        escapeMarkdownV2(time.Now().Format("02/01/2006 15:04:05")),
    )

    log.Printf("[Telegram] Sending test notification to %d target(s)", len(tn.ChatIDs))
    tn.sendToAllChats(message)
}

// Helper methods for configuration management

// IsConfigured ตรวจสอบว่า TelegramNotifier ถูกตั้งค่าหรือไม่
func (tn *TelegramNotifier) IsConfigured() bool {
    return tn.BotToken != "" && len(tn.ChatIDs) > 0
}

// SetBotToken อัปเดต bot token
func (tn *TelegramNotifier) SetBotToken(token string) {
    tn.BotToken = token
}

// AddChatID เพิ่ม chat ID ใหม่
func (tn *TelegramNotifier) AddChatID(chatID string) {
    if strings.TrimSpace(chatID) != "" {
        tn.ChatIDs = append(tn.ChatIDs, strings.TrimSpace(chatID))
    }
}

// RemoveChatID ลบ chat ID
func (tn *TelegramNotifier) RemoveChatID(chatID string) {
    var newChatIDs []string
    for _, id := range tn.ChatIDs {
        if id != chatID {
            newChatIDs = append(newChatIDs, id)
        }
    }
    tn.ChatIDs = newChatIDs
}

// GetChatIDs คืนรายการ chat IDs ที่ตั้งค่าไว้
func (tn *TelegramNotifier) GetChatIDs() []string {
    return tn.ChatIDs
}

// ใช้ MarkdownV2 เพื่อการจัดรูปแบบที่ปลอดภัยและทันสมัยกว่า
func (tn *TelegramNotifier) SendCustomAlert(title, message string) {
	if !tn.IsConfigured() {
		log.Println("[Telegram] Not configured, skipping custom alert.")
		return
	}

	// สร้างข้อความที่จะส่งโดยใช้ MarkdownV2 ที่ปลอดภัย
	fullMessage := fmt.Sprintf(
		"🔵 *%s*\n\n%s\n\n*เวลา:* %s",
		escapeMarkdownV2(title), // หัวข้อ
		escapeMarkdownV2(message), // เนื้อหา
		escapeMarkdownV2(time.Now().Format("02/01/2006 15:04:05")),
	)

	log.Printf("[Telegram] Sending custom alert with title: '%s'", title)
	tn.sendToAllChats(fullMessage) // เรียกใช้ฟังก์ชันกลางที่ส่งหาทุก Chat ID
}


// SendLineEmergencyAlert เป็นฟังก์ชันที่สร้างข้อความแจ้งเตือนฉุกเฉินจาก LINE โดยเฉพาะ
// แล้วเรียกใช้ SendCustomAlert เพื่อส่งข้อความนั้น
func (tn *TelegramNotifier) SendLineEmergencyAlert(lineUserID, question, matchedKeyword string) {
	if !tn.IsConfigured() {
		log.Println("[Telegram] Not configured, skipping LINE emergency alert.")
		return
	}

	// สร้างข้อความแจ้งเตือนฉุกเฉินสำหรับ LINE
	// ใช้ MarkdownV2 เพื่อความปลอดภัย
	alertMessage := fmt.Sprintf(
		"🆘 *LINE EMERGENCY ALERT* 🆘\n\n"+
			"*User ID:* `%s`\n"+
			"*Question:* %s\n"+
			"*Matched Keyword:* `%s`\n"+
			"*Time:* %s\n\n"+
			"⚠️ *Action Required:* กรุณาติดตามผู้ใช้รายนี้เป็นพิเศษ",
		escapeMarkdownV2(lineUserID),
		escapeMarkdownV2(question),
		escapeMarkdownV2(matchedKeyword),
		escapeMarkdownV2(time.Now().Format("2006-01-02 15:04:05")),
	)

	log.Printf("[Telegram] Sending LINE Emergency Alert for user: %s", lineUserID)
	
	// ส่งข้อความที่สร้างขึ้นไปยังทุก Chat ID
	tn.sendToAllChats(alertMessage)
}

// helper function (ถ้ายังไม่มีในไฟล์)
func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}