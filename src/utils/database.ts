import type { Env, User } from "../types";

export async function getOrCreateUser(env: Env, email: string): Promise<string> {
  // First try to get existing user
  const existingUser = await env.DB.prepare(
    `SELECT id FROM user WHERE email = ?`
  ).bind(email).first<{ id: string }>();
  
  if (existingUser) {
    return existingUser.id;
  }

  // Create new user with restricted_user role by default
  const result = await env.DB.prepare(
    `INSERT INTO user (email, role, created_at) VALUES (?, 'restricted_user', datetime('now')) RETURNING id`
  ).bind(email).first<{ id: string }>();
  
  if (!result) {
    throw new Error(`Unable to create user: ${email}`);
  }

  return result.id;
}

export async function getUserRole(env: Env, userId: string): Promise<string> {
  const result = await env.DB.prepare(
    `SELECT role FROM user WHERE id = ?`
  ).bind(userId).first<{ role: string }>();

  return result?.role || "restricted_user";
}

export async function getAllUsers(env: Env): Promise<User[]> {
  const users = await env.DB.prepare(
    `SELECT id, email, role, created_at 
     FROM user 
     ORDER BY email`
  ).all<User>();

  return users.results || [];
}

export async function updateUserRole(env: Env, email: string, role: string): Promise<void> {
  await env.DB.prepare(
    `UPDATE user SET role = ? WHERE email = ?`
  ).bind(role, email).run();
}