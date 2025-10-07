import type { Env, PasswordConfig } from "../types";

export async function validatePassword(password: string, env: Env): Promise<string | null> {
  // Get the latest password configuration
  const config = await getPasswordConfig(env);
  
  // Validate length
  if (password.length < config.min_length) {
    return `Password must be at least ${config.min_length} characters long.`;
  }

  // Count character types
  const alphaCount = (password.match(/[a-zA-Z]/g) || []).length;
  const numericCount = (password.match(/[0-9]/g) || []).length;
  const specialCount = (password.match(/[@$!%*#?&]/g) || []).length;

  // Validate requirements
  const errors: string[] = [];
  
  if (config.require_alpha && alphaCount < config.min_alpha) {
    errors.push(`at least ${config.min_alpha} letter${config.min_alpha > 1 ? 's' : ''}`);
  }
  
  if (config.require_numeric && numericCount < config.min_numeric) {
    errors.push(`at least ${config.min_numeric} number${config.min_numeric > 1 ? 's' : ''}`);
  }
  
  if (config.require_special && specialCount < config.min_special) {
    errors.push(`at least ${config.min_special} special character${config.min_special > 1 ? 's' : ''}`);
  }

  if (errors.length > 0) {
    return `Password must include ${errors.join(', ')}.`;
  }

  return null; // Password is valid
}

export async function getPasswordConfig(env: Env): Promise<PasswordConfig> {
  const config = await env.DB.prepare(
    `SELECT * FROM password_config ORDER BY id DESC LIMIT 1`
  ).first<PasswordConfig>();

  // Return default config if none exists
  return config || {
    min_length: 14,
    require_alpha: true,
    require_numeric: true,
    require_special: true,
    min_alpha: 2,
    min_numeric: 2,
    min_special: 2
  };
}

export async function savePasswordConfig(env: Env, config: Partial<PasswordConfig>, updatedBy: string): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO password_config 
     (min_length, require_alpha, require_numeric, require_special, min_alpha, min_numeric, min_special, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    config.min_length,
    config.require_alpha,
    config.require_numeric,
    config.require_special,
    config.min_alpha,
    config.min_numeric,
    config.min_special,
    updatedBy
  ).run();
}