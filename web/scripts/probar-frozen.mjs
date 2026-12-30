// Solo se sirve la copia temporal, nunca el catálogo de trabajo.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";

const tmp = process.argv[2];
const base = "/flight-anatomy/";
const catalogo = await readFile(join(tmp, "copia.duckdb"));
const rangos = [];
const servidor = await createServer({
  base, logLevel: "error", server: { host: "127.0.0.1", port: 0, hmr: false },
  plugins: [{
    name: "copia-temporal",
    configureServer(vite) {
      vite.middlewares.use((req, res, next) => {
        if (req.url === base + "ensayo") {
          res.setHeader("Content-Type", "text/html");
          return res.end("<!doctype html><title>Frozen DuckLake</title>");
        }
        if (req.url !== base + "copia.duckdb") return next();
        res.setHeader("Accept-Ranges", "bytes");
        const rango = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
        const inicio = Number(rango?.[1] ?? 0);
        const fin = Math.min(Number(rango?.[2] || catalogo.length - 1), catalogo.length - 1);
        if (inicio > fin) return res.writeHead(416).end();
        if (rango) {
          res.statusCode = 206;
          res.setHeader("Content-Range", `bytes ${inicio}-${fin}/${catalogo.length}`);
          if (req.method === "GET") rangos.push([inicio, fin]);
        }
        res.setHeader("Content-Length", fin - inicio + 1);
        res.end(req.method === "HEAD" ? undefined : catalogo.subarray(inicio, fin + 1));
      });
    },
  }],
});
let navegador;
try {
  await servidor.listen();
  navegador = await chromium.launch();
  const pagina = await navegador.newPage();
  const url = servidor.resolvedUrls.local[0];
  await pagina.goto(url + "ensayo");
  const resultado = await pagina.evaluate(async base => {
    const { abrirMotor } = await import(base + "src/duckdb/motor.ts");
    const { motor, conexion: inicial } = await abrirMotor();
    await inicial.close();
    await motor.open({ filesystem: { forceFullHTTPReads: false, allowFullHTTPReads: false, reliableHeadRequests: true } });
    const conexion = await motor.connect();
    const consulta = async sql => (await conexion.query(sql)).toArray().map(f => f.toJSON());
    const datos = { motor: (await consulta("select version() as v"))[0].v };
    try {
      await conexion.query("LOAD ducklake");
      datos.ducklake = (await consulta("select extension_version as v from duckdb_extensions() where extension_name='ducklake' and loaded"))[0].v;
      datos.sqlWasm = "ATTACH 'ducklake:<base>/copia.duckdb' AS copia (READ_ONLY)";
      try {
        await conexion.query(datos.sqlWasm.replace("<base>/", base));
      } catch (e) {
        datos.error = e.message.split("\n")[0].replace(base, "<base>/");
      }
      return datos;
    } finally {
      await conexion.close();
      await motor.terminate();
    }
  }, url);
  if (!rangos.some(([a, b]) => b - a + 1 < catalogo.length) || !resultado.ducklake) throw Error("Falta evidencia HTTP o de la extensión");
  if (!resultado.error) throw Error("Catálogo compatible. Repetir paridad y mediciones antes de cambiar la decisión.");
  if (!/version number 999.*between 64 and 67/.test(resultado.error)) throw Error(resultado.error);
  const paquete = JSON.parse(await readFile("node_modules/@duckdb/duckdb-wasm/package.json", "utf8"));
  await writeFile(join(tmp, "wasm.json"), JSON.stringify({
    ...resultado, navegador: navegador.version(), wasm: paquete.version, rangos, bytes: catalogo.length,
    paridad: null, medianaFriaMs: null, medianaCalienteMs: null,
  }));
} finally {
  await navegador?.close();
  await servidor.close();
}
