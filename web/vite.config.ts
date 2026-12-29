import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/flight-anatomy/",
  plugins: [{
    name: "preview-wasm",
    configurePreviewServer(server) {
      // Evita interrumpir la compilación en streaming de dos workers simultáneos
      // en Chromium. Solo afecta al gzip dinámico de la vista previa local.
      server.middlewares.use((req, _res, next) => {
        if (req.url?.split("?")[0].endsWith(".wasm")) {
          req.headers["accept-encoding"] = "identity";
        }
        next();
      });
    },
  }, {
    name: "pie-compartido",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const pie = readFileSync(resolve(import.meta.dirname, "src/navegacion/pie.html"), "utf8");
        return html.replace("<!-- pie -->", pie);
      },
    },
  }],
  build: {
    rolldownOptions: {
      input: {
        inicio: resolve(import.meta.dirname, "index.html"),
        comparador: resolve(import.meta.dirname, "caso/index.html"),
        aprende: resolve(import.meta.dirname, "aprende/index.html"),
        reto: resolve(import.meta.dirname, "otro-vuelo/index.html"),
        arquitectura: resolve(import.meta.dirname, "arquitectura/index.html"),
        tecnologia: resolve(import.meta.dirname, "tecnologia/index.html"),
        laboratorio: resolve(import.meta.dirname, "laboratorio/index.html"),
      },
    },
  },
});
