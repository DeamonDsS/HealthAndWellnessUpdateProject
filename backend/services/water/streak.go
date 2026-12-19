package water

import "time"

const dateLayout = "2006-01-02"

// CalcStreak นับจำนวนวันติดต่อกันที่ดื่มน้ำถึงเป้า
// totals: key "2006-01-02" -> น้ำรวมของวันนั้น (ml)
// today: วันนี้ตามเวลาไทย (ส่งเข้ามาเพื่อให้ test ได้)
func CalcStreak(totals map[string]int, today time.Time, goal int) int {
	if goal <= 0 {
		return 0
	}

	day := today
	// วันนี้ยังไม่จบ ถ้ายังไม่ถึงเป้าไม่ถือว่าขาด ให้เริ่มนับจากเมื่อวาน
	if totals[day.Format(dateLayout)] < goal {
		day = day.AddDate(0, 0, -1)
	}

	streak := 0
	for totals[day.Format(dateLayout)] >= goal {
		streak++
		day = day.AddDate(0, 0, -1)
	}
	return streak
}