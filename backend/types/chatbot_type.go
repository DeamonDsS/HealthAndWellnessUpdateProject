// D:\health-and-wellness\backend\types\chatbot_types.go

package types

// HistoryMessage ใช้สำหรับรองรับแต่ละ object ใน array 'history'
type HistoryMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}


