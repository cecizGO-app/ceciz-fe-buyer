import path from "path";
import type { IncomingMessage, ServerResponse } from "http";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import tailwindcss from "@tailwindcss/vite";

function handleGoogleLoginRedirect(
	req: IncomingMessage,
	res: ServerResponse,
	next: () => void
) {
	if (!req.url || !req.url.startsWith("/ceciz-go-login")) {
		next();
		return;
	}

	const callbackURL = "http://localhost:5173/?auth_callback=google";

	fetch("https://ceciz-backend.vercel.app/api/auth/sign-in/social", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Accept: "application/json",
			Origin: "http://localhost:5173",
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
				res.setHeader("Location", "/onboarding");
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
			res.setHeader("Location", "/onboarding");
			res.end();
		});
}

function cecizOAuthPlugin(): Plugin {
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

const apiProxy = {
	"/ceciz-go-post": {
		target: "https://ceciz-backend.vercel.app",
		changeOrigin: true,
		secure: true,
		rewrite: () => "/api/auth/sign-in/social",
		headers: {
			Origin: "http://localhost:5173",
		},
	},
	"/api": {
		target: "https://ceciz-backend.vercel.app",
		changeOrigin: true,
		secure: true,
		headers: {
			Origin: "http://localhost:5173",
		},
	},
};

// https://vite.dev/config/
export default defineConfig({
	plugins: [cecizOAuthPlugin(), react(), tailwindcss()],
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
});
