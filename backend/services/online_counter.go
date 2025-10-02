package services

import (
	"sync"
	"time"
)

var onlineUsers = make(map[uint]time.Time)
var mu sync.Mutex

const onlineThreshold = 1 * time.Minute

func Ping(userID uint) {
	mu.Lock()
	defer mu.Unlock()
	onlineUsers[userID] = time.Now()
}

// func CountOnlineUsers() int{
// 	mu.Lock()
// 	defer mu.Unlock()

// 	for userID, lastSeen := range onlineUsers {
// 		if time.Since(lastSeen) > onlineThreshold {
// 			delete(onlineUsers, userID)
// 		}
// 	}

// 	return len(onlineUsers)
// }