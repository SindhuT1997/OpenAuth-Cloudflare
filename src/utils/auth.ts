import type { Env } from "../types";
import { getUserRole } from "./database";

export function generateCsrfToken(): string {
  return crypto.randomUUID();
}

export function getUserIdFromCookie(request: Request): string | null {
  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) return null;
  
  const cookies = cookieHeader.split(';').map(cookie => cookie.trim());
  const sessionCookie = cookies.find(cookie => cookie.startsWith('APP_SESSION='));
  
  if (!sessionCookie) return null;
  
  const cookieValue  = sessionCookie.split('=')[1];
  return decodeURIComponent(cookieValue);
}

export function getCsrfTokenFromCookie(request: Request): string | null {
  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) return null;
  
  const cookies = cookieHeader.split(';').map(cookie => cookie.trim());
  const csrfCookie = cookies.find(cookie => cookie.startsWith('XSRF-TOKEN='));
  
  if (!csrfCookie) return null;
  
  return csrfCookie.split('=')[1];
}

export async function validateCsrfToken(env: Env, userId: string, token: string): Promise<boolean> {
  if (!userId || !token) return false;
  
  const storedToken = await env.AUTH_STORAGE.get(`csrf:${userId}`);
  return storedToken === token;
}

export async function requireAuth(env: Env, request: Request, allowedRoles: string[] = []): Promise<{userId: string, userRole: string} | Response> {
  const userId = getUserIdFromCookie(request);
  if (!userId) {
    return new Response("Unauthorized", { status: 401 });
  }
  // For GET requests, we don't need to validate CSRF token
  if (request.method !== 'GET') {
    const csrfToken = request.headers.get('X-CSRF-Token') || getCsrfTokenFromCookie(request);
    
    if (!csrfToken || !(await validateCsrfToken(env, userId, csrfToken))) {
      return new Response("Invalid CSRF token", { status: 403 });
    }
  }
  const userRole = await getUserRole(env, userId);
  
  if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    return new Response("Forbidden", { status: 403 });
  }

  return { userId, userRole };
}