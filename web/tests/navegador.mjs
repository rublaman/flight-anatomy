import { spawn } from "node:child_process";
import { once } from "node:events";
import { preview } from "vite";

// El puerto lo asigna el sistema. Las pruebas usan el mismo prefijo que Pages.
const servidor = await preview({ preview: { host: "127.0.0.1", port: 0, open: false } });
try {
  const base = servidor.resolvedUrls.local[0];
  for (const prueba of ["motor", "historial", "ingenieria", "athena", "experimentos", "idioma", "recorrido", "guia", "puertas", "diagramas"]) {
    console.log("Comprobando", prueba, "en", base);
    const proceso = spawn(process.execPath, [`tests/revisar-${prueba}.cjs`], {
      env: { ...process.env, BASE_URL: base },
      stdio: "inherit",
    });
    const [codigo, senal] = await once(proceso, "exit");
    if (codigo !== 0) throw new Error(`Falló ${prueba} (${senal ?? codigo})`);
  }
} finally {
  await servidor.close();
}
