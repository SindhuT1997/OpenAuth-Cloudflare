import { issuer } from "@openauthjs/openauth";
import { CloudflareStorage } from "@openauthjs/openauth/storage/cloudflare";
import { PasswordProvider } from "@openauthjs/openauth/provider/password";
import { PasswordUI } from "@openauthjs/openauth/ui/password";
import { createSubjects } from "@openauthjs/openauth/subject";
import { object, string } from "valibot";
import type { Env } from "./types";
import { validatePassword } from "./utils/passwordValidation";
import { sendBrevoEmail } from "./utils/helpers";
import { handleStatic,handleOauthRedirect, handleOauthCallback, handleDashboard, handleGetUsers, handlePatchUsers, handleGetPasswordConfig, handlePostPasswordConfig,  handleLogout, handleDeleteUsers } from "./api_handlers";
import { getOrCreateUser, getUserRole } from "./utils/database";
import { generateCsrfToken } from "./utils/auth";
// This value should be shared between the OpenAuth server Worker and other
// client Workers that you connect to it, so the types and schema validation are
// consistent.
const subjects = createSubjects({
  user: object({
    id: string(),
  }),
});



export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    
    const url = new URL(request.url);
    if (url.pathname === "/static/dashboard.css") {
      return handleStatic(request, env);
    }

     switch (url.pathname) {
      case "/":
        return handleOauthRedirect(url);
      case "/callback":
        return handleOauthCallback(url);
      case "/dashboard":
        return handleDashboard(request, env);
      case "/api/users":
        if (request.method === "GET") return handleGetUsers(request, env);
        if (request.method === "PATCH") return handlePatchUsers(request, env);
        if (request.method === "DELETE") return handleDeleteUsers(request, env);
        break;
      case "/api/password-config":
        if (request.method === "GET") return handleGetPasswordConfig(request, env);
        if (request.method === "POST") return handlePostPasswordConfig(request, env);
        break;
      case "/logout":
        if (request.method === "POST") return handleLogout();
        break;
    }

    // The real OpenAuth server code starts here:
    return issuer({
      storage: CloudflareStorage({
        namespace: env.AUTH_STORAGE,
      }),
      subjects,
      providers: {
        password: PasswordProvider(
          PasswordUI({
             validatePassword: async (password: string) => {
              return await validatePassword(password, env);
            },
            sendCode: async (email, code) => {
              // This is where you would email the verification code to the
              // user, e.g. using Resend:
              // https://resend.com/docs/send-with-cloudflare-workers
              console.log(`Sending code ${code} to ${email}`);
              const apiKey = env.BREVO_API_KEY;
              console.log("Brevo API Key:", apiKey);
              const fromEmail = "donotreply@kangeyalabs.com";

              const subject = "Your Verification Code";
              const htmlContent = `<p>Hello,</p><p>Your verification code is: <strong>${code}</strong></p>`;
              const textContent = `Your verification code is: ${code}`;

              try {
                const result = await sendBrevoEmail(apiKey, fromEmail, email, subject, htmlContent, textContent);
                console.log("Brevo send result:", result);
              } catch (err) {
                console.error("Failed to send email:", err);
                throw err;
              }
            },
            
            copy: {
              input_code: "Code (check Worker logs)",
            },
          }),
        ),
      },
      theme: {
        title: "myAuth",
        background: "#e2d0f7ff",
        primary: "#a0a0ebff",
        favicon: "https://workers.cloudflare.com//favicon.ico",
        logo: {
          dark: "https://imagedelivery.net/wSMYJvS3Xw-n339CbDyDIA/db1e5c92-d3a6-4ea9-3e72-155844211f00/public",
          light:
            "https://imagedelivery.net/wSMYJvS3Xw-n339CbDyDIA/fa5a3023-7da9-466b-98a7-4ce01ee6c700/public",
        },
      },
      success: async (ctx, value) => {
        const userId = await getOrCreateUser(env, value.email);
        const userRole = await getUserRole(env, userId);

        const csrfToken = generateCsrfToken();
        await env.AUTH_STORAGE.put(`csrf:${userId}`, csrfToken, { expirationTtl: 3600 });

        const sessionCookie = `APP_SESSION=${encodeURIComponent(userId)}; Path=/; HttpOnly; Secure; SameSite=Lax`;
        const csrfCookie = `XSRF-TOKEN=${csrfToken}; Path=/; Secure; SameSite=Lax`;

        const headers = new Headers();
        headers.append("Set-Cookie", sessionCookie);
        headers.append("Set-Cookie", csrfCookie);
        headers.append("Location", "/dashboard");

        return new Response(null, { status: 302, headers });
      },
    }).fetch(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;