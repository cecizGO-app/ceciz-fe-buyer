import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";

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
		"/api": {
			target: backendTarget,
			changeOrigin: true,
			secure: isHttpsTarget,
		},
	};

	return {
		plugins: [react(), tailwindcss()],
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
