// file: services/hub.go
package services

import (
    "log"
    "sync"
)

// Client คือตัวแทนของผู้ใช้ 1 คนที่เชื่อมต่อเข้ามาในห้องแชท
// เราใช้ interface{} สำหรับ Conn เพื่อไม่ให้ services ต้อง import gorilla/websocket โดยตรง
type Client struct {
    SessionID uint
    Conn      interface{} // จะเป็น *websocket.Conn
    Send      chan []byte
    IsAdmin   bool        // เพิ่มเพื่อระบุว่าเป็น admin หรือไม่
}

// Hub คือศูนย์กลางที่จัดการทุกอย่าง
type Hub struct {
    // ใช้ map ซ้อน map: map[sessionID]map[*Client]bool
    // เพื่อให้ 1 session รองรับได้หลาย client (เช่น user 1 คน, admin 2 คน ดูจอเดียวกัน)
    rooms      map[uint]map[*Client]bool
    // เพิ่ม admins map เพื่อเก็บ admin clients แยก
    admins     map[*Client]bool
    register   chan *Client
    unregister chan *Client
    mu         sync.RWMutex
}

// สร้าง Hub เป็น Singleton (มีแค่ตัวเดียวในระบบ)
var hubInstance *Hub
var once sync.Once

// GetHub จะสร้างและคืนค่า Hub instance เพียงตัวเดียว
func GetHub() *Hub {
    once.Do(func() {
        hubInstance = &Hub{
            rooms:      make(map[uint]map[*Client]bool),
            admins:     make(map[*Client]bool),
            register:   make(chan *Client),
            unregister: make(chan *Client),
        }
        log.Println("✅ WebSocket Hub initialized.")
        go hubInstance.run()
    })
    return hubInstance
}

// run คือลูปหลักที่จัดการการเข้า-ออกของ Client
func (h *Hub) run() {
    for {
        select {
        case client := <-h.register:
            h.mu.Lock()
            
            // ถ้าเป็น admin ให้เพิ่มเข้า admins map
            if client.IsAdmin {
                h.admins[client] = true
                log.Printf("[WS Hub] Admin client registered. Total admins: %d", len(h.admins))
            }
            
            // เพิ่มเข้า room ตามปกติ
            if h.rooms[client.SessionID] == nil {
                h.rooms[client.SessionID] = make(map[*Client]bool)
            }
            h.rooms[client.SessionID][client] = true
            log.Printf("[WS Hub] Client registered to SessionID: %d. Total clients in room: %d", client.SessionID, len(h.rooms[client.SessionID]))
            h.mu.Unlock()

        case client := <-h.unregister:
            h.mu.Lock()
            
            // ลบจาก admins map ถ้าเป็น admin
            if client.IsAdmin {
                delete(h.admins, client)
                log.Printf("[WS Hub] Admin client unregistered. Total admins: %d", len(h.admins))
            }
            
            // ลบจาก room ตามปกติ
            if room, ok := h.rooms[client.SessionID]; ok {
                if _, clientExists := room[client]; clientExists {
                    delete(room, client)
                    close(client.Send)
                    if len(room) == 0 {
                        delete(h.rooms, client.SessionID)
                        log.Printf("[WS Hub] Room for SessionID: %d is now empty and closed.", client.SessionID)
                    }
                    log.Printf("[WS Hub] Client unregistered from SessionID: %d.", client.SessionID)
                }
            }
            h.mu.Unlock()
        }
    }
}

// SendToSession คือฟังก์ชันสำคัญสำหรับส่งข้อความไปยัง "ห้อง" ที่ต้องการ
func (h *Hub) SendToSession(sessionID uint, message []byte) {
    h.mu.RLock()
    defer h.mu.RUnlock()

    if room, ok := h.rooms[sessionID]; ok {
        if len(room) > 0 {
            log.Printf("[WS Hub] Broadcasting to %d clients in SessionID: %d", len(room), sessionID)
            for client := range room {
                select {
                case client.Send <- message:
                default:
                    // ถ้า channel เต็ม, ปิดการเชื่อมต่อของ client คนนั้น
                    close(client.Send)
                    delete(room, client)
                }
            }
        }
    } else {
        log.Printf("[WS Hub] No clients found for SessionID: %d. Message not sent.", sessionID)
    }
}

// Broadcast ส่งข้อความไปยัง clients ทุกตัว (ใช้สำหรับ emergency หรือ admin notifications)
func (h *Hub) Broadcast(message []byte) {
    h.mu.RLock()
    defer h.mu.RUnlock()
    
    clientCount := 0
    for _, room := range h.rooms {
        for client := range room {
            select {
            case client.Send <- message:
                clientCount++
            default:
                // ถ้า channel เต็ม, ปิดการเชื่อมต่อของ client คนนั้น
                close(client.Send)
                delete(room, client)
            }
        }
    }
    log.Printf("[WS Hub] Broadcasted message to %d clients", clientCount)
}

// SendToAllAdmins ส่งข้อความไปยัง admin clients ทั้งหมด
func (h *Hub) SendToAllAdmins(message []byte) {
    h.mu.RLock()
    defer h.mu.RUnlock()
    
    adminCount := 0
    for admin := range h.admins {
        select {
        case admin.Send <- message:
            adminCount++
        default:
            // ถ้า channel เต็ม, ปิดการเชื่อมต่อของ admin คนนั้น
            close(admin.Send)
            delete(h.admins, admin)
        }
    }
    log.Printf("[WS Hub] Sent message to %d admin clients", adminCount)
}

// RegisterClient เป็นฟังก์ชันที่ Controller จะเรียกเพื่อเพิ่ม Client ใหม่
func (h *Hub) RegisterClient(client *Client) {
    h.register <- client
}

// UnregisterClient เป็นฟังก์ชันที่ Controller จะเรียกเพื่อลบ Client ออก
func (h *Hub) UnregisterClient(client *Client) {
    h.unregister <- client
}

// GetSessionClientsCount คืนจำนวน clients ในห้องนั้น ๆ
func (h *Hub) GetSessionClientsCount(sessionID uint) int {
    h.mu.RLock()
    defer h.mu.RUnlock()
    
    if room, ok := h.rooms[sessionID]; ok {
        return len(room)
    }
    return 0
}

// GetTotalClientsCount คืนจำนวน clients ทั้งหมดในระบบ
func (h *Hub) GetTotalClientsCount() int {
    h.mu.RLock()
    defer h.mu.RUnlock()
    
    total := 0
    for _, room := range h.rooms {
        total += len(room)
    }
    return total
}