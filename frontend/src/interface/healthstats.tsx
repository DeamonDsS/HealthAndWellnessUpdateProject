export interface HealthStats {
  ID?: number;
  age: number;
  weight: number;
  height: number;
  bmi?: number;
  body_fat?: number;
  systolic?: number;      
  diastolic?: number;     
  date_recorded?: string;
  user_id: number;
  gender_id: number;
  chronic_diseases?: string[]; // ✅ new
}

export interface CreateHealthStatFirst {
  age: number;
  weight: number;
  height: number;
  bmi: number;
  body_fat?: number;
  systolic?: number;      
  diastolic?: number;
  date_recorded: string;
  user_id: number; 
  gender_id: number;  
  chronic_diseases?: string[]; // ✅ new
}

export interface CreateHealthStatsLog {
  age?: number;
  weight?: number;
  height?: number;
  bmi?: number;
  body_fat?: number;
  systolic?: number;
  diastolic?: number;
  date_recorded?: string;
  user_id?: number; 
  gender_id?: number;  
  chronic_diseases?: string[]; // ✅ new
}

export interface HealthData {
  age?: number;
  weight?: number;
  height?: number;
  bmi?: number;
  body_fat?: number;
  chronic_diseases?: string[]; // ✅ optional, if you want to display it
}


export interface CreateHealthStats {
  age: number | undefined;
  bmi: number | undefined;
  weight: number | undefined;
  height: number | undefined;
  body_fat?: number | undefined;
  systolic?: number | undefined;
  diastolic?: number | undefined;
  date_recorded: string;
  user_id: number;
  gender_id: number | undefined;
  chronic_diseases?: string[];
}

export interface LeaderboardPayload {
  point: number;
  user_id: number;
  accessory_id: number;
}

export interface ChronicDisease {
  ID: number;
  name: string;
}

export interface FormErrors {
  age?: string;
  weight?: string;
  height?: string;
  gender_id?: string;
  systolic?: string;
  diastolic?: string;
  body_fat?: string;
  general?: string;
}

export interface FormSection {
  id: string;
  title: string;
  icon: React.ComponentType<any>;
  color: string;
  bgColor: string;
}