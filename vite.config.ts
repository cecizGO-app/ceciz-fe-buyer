import path from "path";
import type { IncomingMessage, ServerResponse } from "http";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
import tailwindcss from "@tailwindcss/vite";

function resolveOrigin(req: IncomingMessage): string {
	const host = req.headers.host || "localhost:5173";
	const proto =
		(req.headers["x-forwarded-proto"] as string | undefined)?.split(",")[0] ||
		"http";
	return `${proto}://${host}`;
}

function createCecizOAuthPlugin(backendTarget: string): Plugin {
	const handleGoogleLoginRedirect = (
		req: IncomingMessage,
		res: ServerResponse,
		next: () => void,
	) => {
		if (!req.url || !req.url.startsWith("/ceciz-go-login")) {
			next();
			return;
		}

		const origin = resolveOrigin(req);
		const callbackURL = `${origin}/?auth_callback=google`;

		fetch(`${backendTarget}/api/auth/sign-in/social`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Accept: "application/json",
				Origin: origin,
			},
			body: JSON.stringify({
				provider: "google",
				callbackURL,
				disableRedirect: true,
			}),
		})
			.then(async (r) => {
				const data = (await r.json()) as {
					url?: string;
					data?: { url?: string };
				};
				const redirectUrl = data?.url || data?.data?.url;
				if (!redirectUrl) {
					res.statusCode = 302;
					res.setHeader("Location", "/login?auth_error=oauth_unavailable");
					res.end();
					return;
				}
				const urlObj = new URL(redirectUrl);
				urlObj.searchParams.set("prompt", "select_account");
				res.statusCode = 302;
				res.setHeader("Location", urlObj.toString());
				res.end();
			})
			.catch(() => {
				res.statusCode = 302;
				res.setHeader("Location", "/login?auth_error=oauth_failed");
				res.end();
			});
	};

	return {
		name: "ceciz-oauth-redirect",
		configureServer(server) {
			server.middlewares.use(handleGoogleLoginRedirect);
		},
		configurePreviewServer(server) {
			server.middlewares.use(handleGoogleLoginRedirect);
		},
	};
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), "");
	const backendTarget = (
		env.VITE_API_BASE_URL ||
		env.VITE_AUTH_URL ||
		"http://localhost:3005"
	).replace(/\/$/, "");
	const isHttpsTarget = backendTarget.startsWith("https://");

	const apiProxy = {
		"/ceciz-go-post": {
			target: backendTarget,
			changeOrigin: true,
			secure: isHttpsTarget,
			rewrite: () => "/api/auth/sign-in/social",
		},
		"/api": {
			target: backendTarget,
			changeOrigin: true,
			secure: isHttpsTarget,
		},
	};

	return {
		plugins: [createCecizOAuthPlugin(backendTarget), react(), tailwindcss()],
		resolve: {
			alias: {
				"@": path.resolve(import.meta.dirname, "./src"),
			},
		},
		server: {
			proxy: apiProxy,
		},
		preview: {
			proxy: apiProxy,
		},
	};
});
