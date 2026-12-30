const assert = require("node:assert/strict");
const { readFile } = require("node:fs/promises");
const { join } = require("node:path");
const { chromium } = require("playwright");
const base = process.env.BASE_URL || "http://127.0.0.1:5173/flight-anatomy/";

async function probar(browser, width, idioma, colorScheme) {
  const es = idioma === "es";
  const context = await browser.newContext({ viewport: { width, height: 840 }, colorScheme,
    isMobile: width < 600, hasTouch: width < 600 });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const errores = [];
  page.on("pageerror", e => errores.push(e.message));
  await page.addInitScript(lang => localStorage.setItem("flight-anatomy-idioma", lang), idioma);
  const el = selector => page.locator(selector);
  const pulsar = selector => el(selector).press("Enter");
  const elegir = (id, dato) => el("#" + id).selectOption(String(dato));
  const texto = (selector, fragmento) => el(selector).filter({ hasText: fragmento }).waitFor();
  const ancho = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  const aplicar = async (mensaje) => {
    await pulsar("#cambios-aplicar");
    await texto("#cambios-estado", mensaje);
  };
  const intervalo = async (a, b) => {
    await elegir("cambios-desde", a);
    await elegir("cambios-hasta", b);
  };
  let capturas = 0;
  let fallo = "";
  await page.route("**/capturas/historial.json", async route => {
    capturas++;
    if (fallo === "404") return route.fulfill({ status: 404 });
    const json = await (await route.fetch()).json();
    if (fallo === "origen") json.catalogo = "otro";
    if (fallo === "cambios") json.cambios[1].filas.pop();
    await route.fulfill({ json });
  });
  await page.route("**/capturas/salidas-v3.parquet", route =>
    fallo === "parquet" ? route.fulfill({ body: "V2" }) : route.continue());
  await page.goto(base + "laboratorio/#f4");
  await el("#f4-leer").waitFor();
  assert.equal(capturas, 0);
  assert(await el("#f4-resultado").isHidden());
  assert(await el("#f4-form .primary").isDisabled());
  await elegir("f4-vuelo", 30);
  await elegir("f4-crudo", 30);
  await el("#f4-version").press("ArrowDown");
  await texto("#f4-sql", "VERSION => 3");
  for (fallo of ["404", "origen", "parquet"]) {
    await pulsar("#f4-leer");
    await texto("#f4-estado", fallo === "404" ? (es ? "no disponible" : "unavailable") : (es ? "no coincide" : "does not match"));
    assert(await el("#f4-resultado").isHidden());
  }
  fallo = "";
  if (width < 600) await el("#f4-leer").tap();
  else await pulsar("#f4-leer");
  await texto("#f4-estado", /16 min.*20 min.*30 min/s);
  await texto("#f4-contraste", "1/2");
  await texto("#f4-rastro", /datos-01.parquet.*0.*datos-03.parquet.*0/s);
  await texto("#f4-tabla", /44 min.*20 min/s);
  await elegir("f4-version", "archivos");
  await texto("#f4-sql", "read_parquet");
  await texto("#f4-tabla", /54 min.*30 min/s);
  assert.equal(await el("#f4-tabla tbody tr").count(), 6);
  await ancho();
  await elegir("f4-version", 2);
  await texto("#f4-tabla", /40 min.*16 min/s);
  await elegir("f4-excluir", "datos-01 · pos. 1");
  await elegir("f4-incluir", "datos-03 · pos. 0");
  await elegir("f4-clave", "ID");
  await elegir("f4-publicar", "v3");
  await elegir("f4-limite", "captura");
  await elegir("f4-septiembre", 7);
  await elegir("f4-agosto", 13);
  await pulsar("#f4-form .primary");
  await el('#f4-form [data-estado="error"]').waitFor();
  await elegir("f4-excluir", "datos-01 · pos. 0");
  await pulsar("#f4-form .primary");
  await el('#f4-form [data-estado="correcto"]').waitFor();
  await texto("#f4-copy", "VERSION => 3");
  await elegir("f4-vuelo", 20);
  await texto("#f4-contraste", "2/2");
  await texto("#f4-form .hist-veredicto", /Correct/);
  await elegir("f4-vuelo", 30);
  await elegir("f4-version", 4);
  await elegir("f4-baja", 2);
  await elegir("f4-resto", 20);
  await el("#f4-razon").fill("DL810");
  await pulsar("#f4-variante");
  await texto("#f4-revision", "DL810");
  await ancho();
  // Si el servidor cambia ahora, la descarga debe conservar los bytes ya verificados.
  fallo = "parquet";
  const descarga = page.waitForEvent("download");
  await pulsar("#f4-entrega a");
  const parquet = await descarga;
  assert.equal(parquet.suggestedFilename(), "salidas-v3.parquet");
  assert.deepEqual(await readFile(await parquet.path()), await readFile(join(__dirname, "../public/capturas/salidas-v3.parquet")));
  fallo = "";
  for (const id of [7, 13]) {
    const destino = await el('#f4 a[href*="snapshot=' + id + '#"]').getAttribute("href");
    const inventario = await page.context().newPage();
    await inventario.goto(new URL(destino, base).href);
    assert.equal(await inventario.locator("#arquitectura-snapshot").inputValue(), String(id));
    await inventario.locator("#snapshot-sql").filter({ hasText: "SNAPSHOT_VERSION " + id }).waitFor();
    await inventario.close();
  }
  await pulsar('#f4 a[href="#m4"]');
  await texto("#m4-mapa", /V2.*V3/s);
  await pulsar("#m4-mapa button:first-child");
  await texto("#m4-mapa .mapa-nota", "+4 min");
  await texto("#m4-mapa .mapa-nota", /borrados-01.*datos-01.*datos-03/s);
  for (const par of ["V2 → V4", "V4 → V5", "V5 → V6", "V6 → V7"]) {
    await elegir("m4-par", par);
    await ancho();
  }
  await elegir("m4-clase", es ? "Compactación" : "Compaction");
  await elegir("m4-entra", 6);
  await elegir("m4-sale", 3);
  await pulsar("#m4-form .primary");
  await el('#m4-form [data-estado="correcto"]').waitFor();
  await pulsar('#m4 a[href="#incremental"]');
  await texto("#cambios-marca", "V2");
  await elegir("cambios-prediccion", 24);
  await texto("#cambios-sql", "'salidas', 3, 3");
  fallo = "cambios";
  await aplicar(es ? "no coincide" : "does not match");
  await texto("#cambios-marca", "V2");
  fallo = "";
  await aplicar("16 − 10 + 14 = 20 min");
  await texto("#cambios-eventos", /update_preimage.*update_postimage/s);
  await ancho();
  await page.reload();
  await texto("#cambios-marca", /V3.*20 min/s);
  assert.equal(await el("#f4-vuelo").inputValue(), "30");
  assert.equal(await el("#m4-par").inputValue(), "V6 → V7");
  await aplicar(es ? "Ya aplicado" : "Already applied");
  await texto("#cambios-prueba", /5 IDs.*44 min/s);
  await elegir("cambios-prediccion", 20);
  await texto("#cambios-prueba", /Predicción confirmada|Prediction confirmed/);
  await elegir("cambios-repetir", 20);
  await elegir("cambios-clave", "tabla");
  await elegir("cambios-hueco", "completa");
  await pulsar('#cambios-form button[type="submit"]');
  await el('#cambios-form [data-estado="correcto"]').waitFor();
  await intervalo(4, 4);
  await aplicar("V4");
  await texto("#cambios-prueba", /4 IDs.*40 min/s);
  await pulsar('#cambios-form button[type="submit"]');
  await texto("#cambios-form .hist-veredicto", /3…3/);
  await pulsar("#cambios-inicio");
  await aplicar("V2");
  await texto("#cambios-eventos", "insert");
  await intervalo(3, 5);
  await aplicar(/V3.*V4.*V5/);
  await texto("#cambios-prueba", /4 IDs.*37 min/s);
  await texto("#cambios-marca", /V5.*14 min/s);
  await pulsar("#cambios-variante summary");
  await elegir("cambios-salto", 14);
  await elegir("cambios-sale", 3);
  await el("#cambios-razon").fill("delete + insert");
  await pulsar("#cambios-ver-salto");
  await texto("#cambios-revision", "ID 1");
  await ancho();
  await aplicar(es ? "Ya aplicado" : "Already applied");
  await pulsar('#cambios-form button[type="reset"]');
  await intervalo(4, 5);
  await aplicar(es ? "Falta historial" : "Gap in history");
  await texto("#cambios-marca", "V2");
  await intervalo(3, 5);
  await elegir("cambios-historia", "falta");
  await aplicar(es ? "Falta historial" : "Gap in history");
  await pulsar("#cambios-reconstruir");
  await texto("#cambios-estado", /V5.*14 min/s);
  await texto("#cambios-prueba", /4 IDs.*37 min/s);
  await ancho();
  await pulsar('#f4-form button[type="reset"]');
  assert.equal(await el("#f4-vuelo").inputValue(), "");
  assert.equal(await el("#m4-entra").inputValue(), "6");
  await texto("#cambios-marca", "V5");
  // Un total plausible no basta para recuperar una marca si se han cruzado dos ID.
  await page.evaluate(() => {
    const clave = "consumidor/laboratorio/main.salidas";
    const estado = JSON.parse(localStorage.getItem(clave));
    [estado.filas[0][3], estado.filas[1][3]] = [estado.filas[1][3], estado.filas[0][3]];
    localStorage.setItem(clave, JSON.stringify(estado));
  });
  await page.reload();
  await texto("#cambios-marca", /V2.*16 min/s);
  for (const [numeros, destino] of [["1.1", "tecnologia/?consulta=fases#motor"], ["1.2", "tecnologia/?consulta=fases#motor"],
    ["2.1", "#historial-practicas"], ["2.2", "#historial-practicas"], ["2.3", "#incremental"], ["3.1", "#avisos"],
    ["3.2", "#auditoria"], ["3.3", "#esquema"], ["3.4", "#compactacion"], ["3.5", "#m7"],
    ["3.6", "#similares"], ["4.1", "#athena"], ["4.2", "#coste-athena"], ["4.3", "#ensayo-athena"],
    ["5.1", "#frozen"], ["5.2", "#quack"], ["5.3", "#dbt"]]) {
    await page.keyboard.press("Control+k");
    await el(".busqueda input").fill(numeros);
    assert((await el(".busqueda nav a").first().getAttribute("href")).endsWith(destino), numeros);
    await page.keyboard.press("Escape");
  }
  await page.goto(base + "laboratorio/?lang=" + (es ? "en" : "es") + "#m4");
  assert.equal(await el("#m4-clase option:checked").textContent(), es ? "Compaction" : "Compactación");
  assert.deepEqual(errores, []);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    await probar(browser, 1366, "es", "light");
    await probar(browser, 320, "en", "dark");
    await probar(browser, 390, "es", "dark");
    console.log("F4/M4 · lecturas, publicación, inventarios, cambios y recuperación correctos");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
