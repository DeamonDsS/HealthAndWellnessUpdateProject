package waterintakes

import (
	"testing"
	"time"

	"github.com/healthy/utils/timeutil"
)

func TestParseLoggedTime(t *testing.T) {
	now := time.Now().In(timeutil.BKK)

	if _, err := parseLoggedTime(""); err != nil {
		t.Fatalf("empty should mean now, got %v", err)
	}
	if _, err := parseLoggedTime("not-a-date"); err == nil {
		t.Fatal("bad format should fail")
	}
	future := now.Add(2 * time.Hour).Format(timeLayout)
	if _, err := parseLoggedTime(future); err == nil {
		t.Fatal("future time should fail")
	}
	old := now.AddDate(0, 0, -10).Format(timeLayout)
	if _, err := parseLoggedTime(old); err == nil {
		t.Fatal("10 days ago should fail")
	}
	ok := now.Add(-1 * time.Hour).Format(timeLayout)
	if _, err := parseLoggedTime(ok); err != nil {
		t.Fatalf("1 hour ago should pass, got %v", err)
	}
}

func TestRemaining(t *testing.T) {
	if remaining(2000, 500) != 1500 || remaining(2000, 2500) != 0 {
		t.Fatal("remaining wrong")
	}
}