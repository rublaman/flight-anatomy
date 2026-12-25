import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/flight-anatomy/",
  plugins: [{
    name: "pie-compartido",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const pie = readFileSync(resolve(import.meta.dirname, "src/pie.html"), "utf8");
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
