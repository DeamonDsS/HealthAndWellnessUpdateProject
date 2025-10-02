package notification

import (
	"fmt"
	"net/http"
	"os"
	"strconv"
	"sync"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	"github.com/healthy/entity"
	"github.com/healthy/services"
)

type WebSocketClient struct {
	Conn      *websocket.Conn
	WriteLock sync.Mutex
}

func (c *WebSocketClient) SafeWriteJSON(v interface{}) error {
	c.WriteLock.Lock()
	defer c.WriteLock.Unlock()
	return c.Conn.WriteJSON(v)
}

type NotificationController struct {
	service *services.NotificationService
	clients sync.Map 
}

func NewNotificationController(s *services.NotificationService) *NotificationController {
	return &NotificationController{
		service: s,
	}
}

func (c *NotificationController) GetNotifications(ctx *gin.Context) {
	claims := ctx.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID

	var allNotis []entity.Notification

	personalNotis, err := c.service.GetByUser(userID)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	allNotis = append(allNotis, personalNotis...)

	ctx.JSON(http.StatusOK, allNotis)
}

func (c *NotificationController) CreateNotification(ctx *gin.Context) {
	var noti entity.Notification
	if err := ctx.ShouldBindJSON(&noti); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if noti.ReceiverID == 1 {
		// ส่งถึง admin group
		adminNotis, err := c.service.CreateToAdmin(&noti)
		if err != nil {
			ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		for _, n := range adminNotis {
			go c.pushNotification(n)
		}

		ctx.JSON(http.StatusOK, gin.H{"success": true})
		return
	}

	// ส่งถึงผู้ใช้ทั่วไป
	if err := c.service.Create(&noti); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	go c.pushNotification(noti)

	ctx.JSON(http.StatusOK, gin.H{"success": true, "notification": noti})
}

func (c *NotificationController) pushNotification(noti entity.Notification) {
	clientAny, ok := c.clients.Load(noti.ReceiverID)
	if !ok {
		return
	}

	client := clientAny.(*WebSocketClient)
	fmt.Printf("Push noti %d to uid %d\n", noti.ID, noti.ReceiverID)

	if err := client.SafeWriteJSON(noti); err != nil {
		fmt.Println("WS send error:", err)
		client.Conn.Close()
		c.clients.Delete(noti.ReceiverID)
	}
}

func (c *NotificationController) MarkAsRead(ctx *gin.Context) {
	idStr := ctx.Param("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "invalid notification id"})
		return
	}
	if err := c.service.MarkAsRead(uint(id)); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, gin.H{"success": true})
}

func (c *NotificationController) MarkAllAsRead(ctx *gin.Context) {
	claims := ctx.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID

	fmt.Printf("Marking all notifications as read for user: %d\n", userID)

	if err := c.service.MarkAllAsRead(userID); err != nil {
		fmt.Printf("Error marking all as read: %v\n", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	fmt.Printf("Successfully marked all as read for user: %d\n", userID)
	ctx.JSON(http.StatusOK, gin.H{"success": true})
}

// --- WebSocket ---

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true },
}

func (c *NotificationController) WsHandler(ctx *gin.Context) {
	tokenString := ctx.Query("token")
	if tokenString == "" {
		ctx.JSON(http.StatusUnauthorized, gin.H{"error": "missing token"})
		return
	}

	jwtWrapper := &services.JwtWrapper{
		SecretKey:       os.Getenv("JWT_SECRET_KEY"),
		Issuer:          "AuthService",
		ExpirationHours: 24,
	}

	claims, err := jwtWrapper.ValidateToken(tokenString)
	if err != nil {
		ctx.JSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
		return
	}

	conn, err := upgrader.Upgrade(ctx.Writer, ctx.Request, nil)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	userID := claims.UserID
	client := &WebSocketClient{Conn: conn}
	c.clients.Store(userID, client)

	defer func() {
		conn.Close()
		c.clients.Delete(userID)
	}()

	for {
		if _, _, err := conn.ReadMessage(); err != nil {
			break
		}
	}
}
