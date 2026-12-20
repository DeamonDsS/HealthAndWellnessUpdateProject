package vitals

import "math"

func BMI(weightKg, heightCm float64) float64 {
	m := heightCm / 100
	return math.Round(weightKg/(m*m)*100) / 100
}

func Validate(age uint, weightKg, heightCm float64, bodyFat, systolic, diastolic uint) string {
	switch {
	case age == 0 || age > 120:
		return "invalid age"
	case weightKg <= 0 || weightKg > 500:
		return "invalid weight"
	case heightCm <= 0 || heightCm > 300:
		return "invalid height"
	case bodyFat > 100:
		return "invalid body_fat"
	case systolic > 300 || diastolic > 200:
		return "invalid blood pressure"
	case systolic > 0 && diastolic > 0 && systolic < diastolic:
		return "systolic must be >= diastolic"
	}
	return ""
}