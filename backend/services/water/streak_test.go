package water

import (
	"testing"
	"time"

	"github.com/healthy/utils/timeutil"
)

func TestCalcStreak(t *testing.T) {
	today := time.Date(2026, 12, 19, 0, 0, 0, 0, timeutil.BKK)
	const goal = 2000

	tests := []struct {
		name   string
		totals map[string]int
		goal   int
		want   int
	}{
		{"ไม่มีข้อมูลเลย", map[string]int{}, goal, 0},
		{"goal เป็น 0", map[string]int{"2026-12-19": 3000}, 0, 0},
		{"วันนี้ครบ + ก่อนหน้า 2 วัน", map[string]int{
			"2026-12-19": 2000, "2026-12-18": 2500, "2026-12-17": 2100,
		}, goal, 3},
		{"วันนี้ยังไม่ถึงเป้า แต่เมื่อวานและก่อนหน้าครบ (ต้องไม่ถือว่าขาด)", map[string]int{
			"2026-12-19": 300, "2026-12-18": 2500, "2026-12-17": 2100,
		}, goal, 2},
		{"ขาดกลางทาง", map[string]int{
			"2026-12-19": 2000, "2026-12-17": 2500,
		}, goal, 1},
		{"วันนี้และเมื่อวานไม่ถึง", map[string]int{
			"2026-12-19": 100, "2026-12-18": 500, "2026-12-17": 2500,
		}, goal, 0},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := CalcStreak(tt.totals, today, tt.goal); got != tt.want {
				t.Fatalf("want %d, got %d", tt.want, got)
			}
		})
	}
}