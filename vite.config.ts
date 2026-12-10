import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { build } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

function sandboxBoot(): Plugin {
  let code = "";

  const bundle = async () => {
    const result = await build({
      absWorkingDir: root,
      entryPoints: [path.join(root, "src/sandbox/boot.tsx")],
      bundle: true,
      format: "iife",
      platform: "browser",
      write: false,
      jsx: "automatic",
      target: ["es2020"],
      define: {
        "process.env.NODE_ENV": '"production"',
      },
      legalComments: "none",
      logLevel: "silent",
    });
    code = result.outputFiles[0]?.text ?? "";
  };

  return {
    name: "sandbox-boot",
    buildStart() {
      return bundle();
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split("?")[0];
        if (url !== "/sandbox-boot.js") {
          next();
          return;
        }
        try {
          await bundle();
          res.setHeader("Content-Type", "text/javascript; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(code);
        } catch (error) {
          next(error);
        }
      });
    },
    async generateBundle() {
      await bundle();
      this.emitFile({
        type: "asset",
        fileName: "sandbox-boot.js",
        source: code,
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), sandboxBoot()],
  optimizeDeps: {
    include: ["pdf-lib", "@pdf-lib/fontkit/dist/fontkit.es.js", "pako"],
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },
});
