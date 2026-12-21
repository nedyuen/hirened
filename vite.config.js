import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Dev-only: serve the Vercel-style /api/chat function from `npm run dev` (in production Vercel runs it).
function devApi() {
  return {
    name: "dev-api",
    configureServer(server) {
      server.middlewares.use("/api/chat", async (req, res) => {
        try {
          Object.assign(process.env, loadEnv("development", process.cwd(), ""));
          let raw = "";
          for await (const c of req) raw += c;
          try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
          const mod = await server.ssrLoadModule("/api/chat.js");
          await mod.default(req, res);
        } catch (e) {
          console.error(e);
          res.statusCode = 500;
          res.end("dev api error");
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devApi()],
});
