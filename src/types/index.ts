export interface PasswordConfig {
  id?: number;
  min_length: number;
  require_alpha: boolean;
  require_numeric: boolean;
  require_special: boolean;
  min_alpha: number;
  min_numeric: number;
  min_special: number;
  updated_at?: string;
  updated_by?: string;
}

export interface User {
  id: string;
  email: string;
  role: string;
  created_at: string;
}

export interface Env {
  DB: D1Database;
  AUTH_STORAGE: KVNamespace;
  BREVO_API_KEY: string;
}