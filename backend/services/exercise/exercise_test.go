package exercise

import (
	"math"
	"testing"
)

func TestEstimateMinutes(t *testing.T) {
	tests := []struct{ cardio, sets, want int }{
		{0, 0, 0},
		{30, 0, 30},
		{0, 12, 30},
		{10, 5, 23}, // 22.5 ปัดขึ้น เหมือน Math.round ฝั่ง frontend
		{0, 3, 8},   // 7.5
	}
	for _, tt := range tests {
		if got := EstimateMinutes(tt.cardio, tt.sets); got != tt.want {
			t.Errorf("EstimateMinutes(%d,%d) = %d, want %d", tt.cardio, tt.sets, got, tt.want)
		}
	}
}

func TestCalories(t *testing.T) {
	if got := Calories(10, 12); math.Abs(got-120) > 0.01 {
		t.Fatalf("want 120, got %v", got)
	}
}