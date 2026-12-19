package timeutil

import (
	"testing"
	"time"
)

func TestDateOf_EarlyMorningThaiTime(t *testing.T) {
	// 01:00 น. เวลาไทยของวันที่ 19 = 18:00 UTC ของวันที่ 18
	utc := time.Date(2026, 12, 18, 18, 0, 0, 0, time.UTC)

	got := DateOf(utc).Format("2006-01-02")
	if got != "2026-12-19" {
		t.Fatalf("want 2026-12-19, got %s", got)
	}

	// ของเดิม Truncate(24h) จะได้วันที่ 18 (ผิด) ใช้เป็นเคสพิสูจน์ว่าแก้ bug จริง
	old := utc.Truncate(24 * time.Hour).Format("2006-01-02")
	if old != "2026-12-18" {
		t.Fatalf("sanity check failed: %s", old)
	}
}