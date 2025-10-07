import type { Env } from "./types";
import { requireAuth, generateCsrfToken } from "./utils/auth";
import { getPasswordConfig, savePasswordConfig } from "./utils/passwordValidation";
import { renderDashboard } from "./dashboard";
// import { v4 as uuidv4 } from 'uuid';

/**
 * Handles serving the static dashboard CSS file.
 */
export async function handleStatic(request: Request, env: Env): Promise<Response> {
  const css = await env.AUTH_STORAGE.get("dashboard.css");
  if (!css) {
    return new Response("CSS file not found", { status: 404 });
  }
  return new Response(css, {
    headers: { "Content-Type": "text/css" },
  });
}

/**
 * Handles the initial OAuth redirection.
 */
export async function handleOauthRedirect(url: URL): Promise<Response> {
  url.searchParams.set("redirect_uri", url.origin + "/callback");
  url.searchParams.set("client_id", "your-client-id");
  url.searchParams.set("response_type", "code");
  url.pathname = "/authorize";
  return Response.redirect(url.toString());
}

/**
 * Handles the OAuth callback.
 */
export async function handleOauthCallback(url: URL): Promise<Response> {
  return Response.json({
    message: "OAuth flow complete!",
    params: Object.fromEntries(url.searchParams.entries()),
  });
}

/**
 * Renders the user dashboard if authenticated.
 */
export async function handleDashboard(request: Request, env: Env): Promise<Response> {
  const authResult = await requireAuth(env, request);
  if (authResult instanceof Response) return authResult;

  const userEmail = await env.DB.prepare(
    `SELECT email FROM user WHERE id = ?`
  ).bind(authResult.userId).first<{ email: string }>();

  if (!userEmail) {
    return new Response("User not found", { status: 404 });
  }

  const csrfToken = generateCsrfToken();
  await env.AUTH_STORAGE.put(`csrf:${authResult.userId}`, csrfToken, { expirationTtl: 3600 });

  return renderDashboard(userEmail.email, authResult.userRole, csrfToken);
}

/**
 * Handles GET request for all users.
 */
export async function handleGetUsers(request: Request, env: Env): Promise<Response> {
    const authResult = await requireAuth(env, request, ["admin", "super_user"]);
    if (authResult instanceof Response) return authResult;

    const users = await env.DB.prepare(
        `SELECT id, email, role, enabled, created_at FROM user ORDER BY email`
    ).all<{ id: string; email: string; role: string; enabled: number; created_at: string }>();

    return Response.json(users.results || []);
}


/**
 * Handles PATCH request to update a user's role.
 */
export async function handlePatchUsers(request: Request, env: Env): Promise<Response> {
    const authResult = await requireAuth(env, request, ["admin", "super_user"]);
    if (authResult instanceof Response) return authResult;

  try {
    const { email, role, enabled } = await request.json() as { email: string; role?: string; enabled?: boolean };
        const validRoles = ["restricted_user", "admin", "super_user", "rwuser", "rouser"];
        
        if (role && !validRoles.includes(role)) {
            return new Response("Invalid role", { status: 400 });
        }

        let query = "UPDATE user SET ";
        const params = [];
        
        if (role) {
            query += "role = ?";
            params.push(role);
        }
        
        if (enabled !== undefined) {
            if (role) query += ", ";
            query += "enabled = ?";
            params.push(enabled ? 1 : 0);
        }
        
        query += " WHERE email = ?";
        params.push(email);

        await env.DB.prepare(query).bind(...params).run();

        return new Response("User updated successfully", { status: 200 });
    } catch (error) {
        console.error("Error updating user:", error);
        return new Response("Error updating user", { status: 500 });
    }
}

// Add handleDeleteUsers function
export async function handleDeleteUsers(request: Request, env: Env): Promise<Response> {
    const authResult = await requireAuth(env, request, ["admin", "super_user"]);
    if (authResult instanceof Response) return authResult;

  try {
    const { email } = await request.json() as { email: string };
        
        // Prevent users from deleting themselves
        const authHeader = request.headers.get('Authorization');
        const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
        
        if (token) {
            const payload = JSON.parse(atob(token.split('.')[1]));
            if (payload.email === email) {
                return new Response("Cannot delete your own account", { status: 400 });
            }
        }

        await env.DB.prepare(
            `DELETE FROM user WHERE email = ?`
        ).bind(email).run();

        return new Response("User deleted successfully", { status: 200 });
    } catch (error) {
        console.error("Error deleting user:", error);
        return new Response("Error deleting user", { status: 500 });
    }
}

/**
 * Handles GET request for password configuration.
 */
export async function handleGetPasswordConfig(request: Request, env: Env): Promise<Response> {
  const authResult = await requireAuth(env, request, ["admin", "super_user"]);
  if (authResult instanceof Response) return authResult;

  const config = await getPasswordConfig(env);
  return Response.json(config);
}

/**
 * Handles POST request to save password configuration.
 */
export async function handlePostPasswordConfig(request: Request, env: Env): Promise<Response> {
  const authResult = await requireAuth(env, request, ["admin", "super_user"]);
  if (authResult instanceof Response) return authResult;

  try {
    const config = await request.json() as Partial<import("./utils/passwordValidation").PasswordConfig>;
    const user = await env.DB.prepare(
      `SELECT email FROM user WHERE id = ?`
    ).bind(authResult.userId).first<{ email: string }>();

    await savePasswordConfig(env, config, user?.email || authResult.userId);
    return new Response("Configuration saved successfully", { status: 200 });
  } catch (error) {
    console.error("Error saving password configuration:", error);
    return new Response("Error saving configuration", { status: 500 });
  }
}

/**
 * Handles user logout.
 */
export async function handleLogout(): Promise<Response> {
  const headers = new Headers();
  headers.append("Set-Cookie", "APP_SESSION=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  headers.append("Location", "/");
  return new Response("Logged out", { status: 302, headers });
}


// // Helper function for domain validation
// function isValidDomain(domain: string): boolean {
//   const domainRegex = /^(?!-)[A-Za-z0-9-]{1,63}(?<!-)(\.[A-Za-z]{2,})+$/;
//   return domainRegex.test(domain);
// }

// /**
//  * Handles GET request to fetch all domains.
//  */
// export async function handleGetDomains(request: Request, env: Env): Promise<Response> {
//   const authResult = await requireAuth(env, request, ["admin", "super_user"]);
//   if (authResult instanceof Response) return authResult;

//   try {
//     const { results } = await env.DB.prepare(
//       `SELECT id, domain, enabled, created_at FROM domains ORDER BY domain`
//     ).all<{ id: string; domain: string; enabled: number; created_at: string }>();

//     // D1 returns enabled as 1 or 0, so convert to boolean for the frontend
//     const domains = results.map(d => ({
//       ...d,
//       enabled: d.enabled === 1
//     }));
//     return Response.json(domains);
//   } catch (error) {
//     console.error("Error fetching domains:", error);
//     return new Response("Failed to fetch domains", { status: 500 });
//   }
// }

// /**
//  * Handles POST request to create a new domain.
//  */
// export async function handlePostDomain(request: Request, env: Env): Promise<Response> {
//   const authResult = await requireAuth(env, request, ["admin", "super_user"]);
//   if (authResult instanceof Response) return authResult;

//   try {
//     const { domain } = await request.json() as { domain: string };

//     if (!domain || !isValidDomain(domain)) {
//       return new Response("Invalid domain name", { status: 400 });
//     }

//     // Check for existing domain to prevent duplicates
//     const existing = await env.DB.prepare(
//       `SELECT id FROM domains WHERE domain = ?`
//     ).bind(domain).first();

//     if (existing) {
//       return new Response("Domain already exists", { status: 409 });
//     }

//     const newId = uuidv4();
//     await env.DB.prepare(
//       `INSERT INTO domains (id, domain, enabled, created_at) VALUES (?, ?, ?, ?)`
//     ).bind(newId, domain, 1, new Date().toISOString()).run();

//     return new Response("Domain added successfully", { status: 201 });
//   } catch (error) {
//     console.error("Error adding domain:", error);
//     return new Response("Failed to add domain", { status: 500 });
//   }
// }

// /**
//  * Handles PATCH request to update a domain's status.
//  */
// export async function handlePatchDomain(request: Request, env: Env, id: string): Promise<Response> {
//   const authResult = await requireAuth(env, request, ["admin", "super_user"]);
//   if (authResult instanceof Response) return authResult;

//   try {
//     const { enabled } = await request.json() as { enabled: boolean };

//     if (typeof enabled !== 'boolean') {
//       return new Response("Invalid status provided", { status: 400 });
//     }

//     const { success } = await env.DB.prepare(
//       `UPDATE domains SET enabled = ? WHERE id = ?`
//     ).bind(enabled ? 1 : 0, id).run();

//     if (!success) {
//       return new Response("Domain not found", { status: 404 });
//     }

//     return new Response("Domain updated successfully", { status: 200 });
//   } catch (error) {
//     console.error("Error updating domain:", error);
//     return new Response("Failed to update domain", { status: 500 });
//   }
// }

// /**
//  * Handles DELETE request to delete a domain.
//  */
// export async function handleDeleteDomain(request: Request, env: Env, id: string): Promise<Response> {
//   const authResult = await requireAuth(env, request, ["admin", "super_user"]);
//   if (authResult instanceof Response) return authResult;

//   try {
//     const { success } = await env.DB.prepare(
//       `DELETE FROM domains WHERE id = ?`
//     ).bind(id).run();

//     if (!success) {
//       return new Response("Domain not found", { status: 404 });
//     }

//     return new Response("Domain deleted successfully", { status: 200 });
//   } catch (error) {
//     console.error("Error deleting domain:", error);
//     return new Response("Failed to delete domain", { status: 500 });
//   }
// }

// export async function isAllowedDomain(env: Env, email: string): Promise<boolean> {
//   const domainPart = email.split("@")[1]; // ex: gmail.com
//   if (!domainPart) return false;

//   const row = await env.DB.prepare(
//     `SELECT id FROM domains WHERE domain = ? AND enabled = 1`
//   ).bind(`@${domainPart}`).first();
//   console.log("Domain check for", domainPart, "found:", row);
//   return !!row;
// }