package timeutil

import "time"

// ไทยไม่มี DST ใช้ FixedZone ได้เลย ไม่ต้องพึ่ง tzdata (กันปัญหาบน Windows)
var BKK = time.FixedZone("ICT", 7*3600)

// DateOf คืนวันที่ 00:00 ตามเวลาไทยของ t
func DateOf(t time.Time) time.Time {
	t = t.In(BKK)
	return time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, BKK)
}

func Today() time.Time { return DateOf(time.Now()) }