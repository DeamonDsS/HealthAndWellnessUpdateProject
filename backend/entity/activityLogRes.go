package entity

import "time"

type ActivityLogJoin struct {
	ID           uint      `json:"id"`
	UserID       *uint      `json:"user_id"`
	IPAddress    string    `json:"ip_address"`
	UserName     string    `json:"user_name"`
	Action       string    `json:"action"`
	TargetTypeID uint      `json:"target_type_id"`
	TargetName   string    `json:"target_name"`
	TargetID     uint      `json:"target_id"`
	CreatedAt    time.Time `json:"created_at"`
}
