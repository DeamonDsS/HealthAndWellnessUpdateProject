package vitals

import "testing"

func TestBMI(t *testing.T) {
	if got := BMI(70, 170); got != 24.22 {
		t.Fatalf("BMI(70,170) = %v, want 24.22", got)
	}
}

func TestValidate(t *testing.T) {
	cases := []struct {
		name          string
		age           uint
		w, h          float64
		fat, sys, dia uint
		want          string
	}{
		{"ok", 30, 70, 170, 20, 120, 80, ""},
		{"bp optional", 30, 70, 170, 0, 0, 0, ""},
		{"age zero", 0, 70, 170, 0, 0, 0, "invalid age"},
		{"age too high", 121, 70, 170, 0, 0, 0, "invalid age"},
		{"weight zero", 30, 0, 170, 0, 0, 0, "invalid weight"},
		{"height too high", 30, 70, 301, 0, 0, 0, "invalid height"},
		{"body fat over 100", 30, 70, 170, 101, 0, 0, "invalid body_fat"},
		{"bp swapped", 30, 70, 170, 0, 80, 120, "systolic must be >= diastolic"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if got := Validate(c.age, c.w, c.h, c.fat, c.sys, c.dia); got != c.want {
				t.Fatalf("got %q, want %q", got, c.want)
			}
		})
	}
}