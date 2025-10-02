export interface CreateCardioExercise {
  ID?: number;
  dailylog_id?: number;
  cardio_exercise_type_id?: number;
  duration_min?: number;
  calories: number;
}

export interface CreateStrengthExercise {
  ID?: number;
  dailylog_id?: number;
  strength_exercise_type_id?: number;
  sets: number;
  reps: number;
  weight_kg: number;
}