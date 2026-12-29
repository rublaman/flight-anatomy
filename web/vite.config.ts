import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import { traducirHtml } from "./src/traducir-html.ts";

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
    name: "paginas-bilingues",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const pagina = html.replace(/<!-- (cabecera|pie|preferencias) -->/g, (_, nombre) =>
          readFileSync(resolve(import.meta.dirname, "src/navegacion/" + nombre + ".html"), "utf8"));
        // El HTML inicial es inglés incluso sin JS. El contenido en español es
        // inerte hasta que se selecciona, antes de montar los módulos de la página.
        const comienzo = pagina.indexOf("<body>") + "<body>".length;
        const final = pagina.indexOf('<script type="module"');
        if (comienzo < "<body>".length || final < comienzo) throw new Error("Falta el cuerpo o el módulo de la página");
        const cuerpo = pagina.slice(comienzo, final);
        return pagina.slice(0, comienzo) + traducirHtml(cuerpo, true) +
          '<template id="contenido-es">' + traducirHtml(cuerpo, false) + '</template>' +
          `<script>
            {
              const es = document.getElementById("contenido-es");
              if (document.documentElement.lang === "es") {
                document.body.replaceChildren(es.content);
                document.documentElement.style.removeProperty("visibility");
              } else es.remove();
            }
          </script>` + pagina.slice(final);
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
