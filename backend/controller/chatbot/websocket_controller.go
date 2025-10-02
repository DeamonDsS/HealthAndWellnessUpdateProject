// file: controller/chatbot/websocket_controller.go
package chatbot

import (
    "log"
    "net/http"
    "strconv"

    "github.com/gin-gonic/gin"
    "github.com/gorilla/websocket"
    "github.com/healthy/services"
 )

var upgrader = websocket.Upgrader{
    ReadBufferSize:  1024,
    WriteBufferSize: 1024,
    CheckOrigin: func(r *http.Request ) bool {
        // ใน Production ควรจำกัด Origin ให้เข้มงวดกว่านี้
        return true
    },
}

// WsChatHandler คือ Handler ใหม่สำหรับแชทโดยเฉพาะ
func WsChatHandler(c *gin.Context) {
    // --- 1. ดึง SessionID และ Token จาก Query Parameter ---
    sessionIdStr := c.Query("sessionId")
    token := c.Query("token") // Frontend ส่ง token มาเพื่อยืนยันตัวตน

    if sessionIdStr == "" || token == "" {
        log.Println("[WS Error] Missing sessionId or token query parameter")
        return
    }
    sessionId, err := strconv.ParseUint(sessionIdStr, 10, 64)
    if err != nil {
        log.Printf("[WS Error] Invalid sessionId: %s", sessionIdStr)
        return
    }
    // (ใน Production ควรมีการ Validate Token ตรงนี้ เพื่อความปลอดภัยสูงสุด)

    // --- 2. อัปเกรดการเชื่อมต่อเป็น WebSocket ---
    conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
    if err != nil {
        log.Printf("[WS Error] Failed to upgrade connection for SessionID %d: %v", sessionId, err)
        return
    }

    // --- 3. สร้าง Client และลงทะเบียนกับ Hub ---
    client := &services.Client{
        SessionID: uint(sessionId),
        Conn:      conn,
        Send:      make(chan []byte, 256),
    }
    hub := services.GetHub()
    hub.RegisterClient(client)

    // --- 4. เริ่ม Goroutine สำหรับการเขียนและอ่าน (ทำงานเบื้องหลัง) ---
    go writePump(client)
    go readPump(client)
}

// writePump ทำหน้าที่ส่งข้อความจาก Hub ไปยัง Client (Browser)
func writePump(c *services.Client) {
    conn := c.Conn.(*websocket.Conn)
    defer func() {
        conn.Close()
    }()
    for {
        message, ok := <-c.Send
        if !ok {
            // Hub ปิด channel นี้, ส่งข้อความปิดการเชื่อมต่อ
            conn.WriteMessage(websocket.CloseMessage, []byte{})
            return
        }
        if err := conn.WriteMessage(websocket.TextMessage, message); err != nil {
            log.Printf("[WS Write Error] SessionID %d: %v", c.SessionID, err)
            return
        }
    }
}

// readPump ทำหน้าที่อ่านข้อความจาก Client (เพื่อตรวจจับการปิดการเชื่อมต่อ)
func readPump(c *services.Client) {
    conn := c.Conn.(*websocket.Conn)
    defer func() {
        services.GetHub().UnregisterClient(c)
        conn.Close()
    }()
    // ตั้งค่าพื้นฐาน
    conn.SetReadLimit(512)
    // conn.SetReadDeadline(time.Now().Add(60 * time.Second))
    // conn.SetPongHandler(func(string) error { conn.SetReadDeadline(time.Now().Add(60 * time.Second)); return nil })

    for {
        // อ่านข้อความที่อาจจะส่งมาจาก client แต่เราไม่ได้ใช้ข้อมูลนั้น
        if _, _, err := conn.ReadMessage(); err != nil {
            if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
                log.Printf("[WS Read Error] SessionID %d: %v", c.SessionID, err)
            }
            break // ออกจาก loop เมื่อการเชื่อมต่อถูกปิด
        }
    }
}
