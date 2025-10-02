export interface CreateWaterIntake {
  ID?: number;
  amount?: number; 
  dailylog_id?: number;
  time_logged?: string;
}

export interface CreateWaterIntakeLog {
  ID?: number;
  amount?: number; 
  time_logged?: string;
  user_id: number;
}

export interface EnsureData {
  ID?: number;
  user_id: number;
  date: string;
}

export interface StoreWaterData {
  ID?: number;
  amount?: number; 
  time_logged?: string;
  dailylog_id: number;
  dailylog_date: string
  user_id: number;
}

export interface DailyGoal {
  min_intake_liters: number,
	max_intake_liters: number,
	notes: string,
}
