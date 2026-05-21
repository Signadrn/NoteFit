// ────────────────────────────────────────────────────────────
// Type definitions — data disimpan di MySQL via backend API
// ────────────────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  gender: 'male' | 'female';
  birth_date: string;
  weight_kg: number;
  height_cm: number;
  calorie_target: number;
  water_target_ml: number;
  created_at: number;
  updated_at: number;
}

export interface NutritionLog {
  id: string;
  user_id: string;
  log_date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  total_calories: number;
  total_protein_g: number;
  total_carb_g: number;
  total_fat_g: number;
  created_at: number;
}

export interface NutritionLogItem {
  id: string;
  nutrition_log_id: string;
  food_item_id: string;
  food_name: string;
  quantity_g: number;
  calories: number;
  protein_g: number;
  carb_g: number;
  fat_g: number;
}

export interface HydrationLog {
  id: string;
  user_id: string;
  log_date: string;
  total_ml: number;
  entries: { time: string; ml: number }[];
  created_at: number;
}

export interface Exercise {
  id: string;
  user_id: string;
  log_date: string;
  activity_name: string;
  met_value: number;
  duration_min: number;
  calories_burned: number;
  notes?: string;
  created_at: number;
}

export interface BloodDonation {
  id: string;
  user_id: string;
  donation_date: string;
  location_name: string;
  blood_type: string;
  hemoglobin_level?: number;
  volume_ml: number;
  next_eligible_date: string;
  notes?: string;
  created_at: number;
}
