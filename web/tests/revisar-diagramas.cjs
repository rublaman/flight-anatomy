// Con Vite activo y las dependencias de web instaladas.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE_URL || "http://localhost:5173/flight-anatomy/";

async function probar(browser, width, colorScheme) {
  const page = await browser.newPage({
    viewport: { width, height: width < 600 ? 740 : 900 },
    isMobile: width < 600, hasTouch: width < 600, colorScheme,
    reducedMotion: width < 600 ? "reduce" : "no-preference",
  });
  await page.addInitScript(() => localStorage.setItem("flight-anatomy-idioma", "es"));
  page.setDefaultTimeout(12000);
  const errores = [];
  page.on("pageerror", e => errores.push(e.message));
  const el = selector => page.locator(selector);
  const ir = async url => {
    await page.goto(base + url);
    await page.evaluate(() => document.fonts.ready);
  };
  const texto = (selector, fragmento) => el(selector).filter({ hasText: fragmento }).first().waitFor();
  async function comprobarAncho() {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const recortes = await el(".secuencia:visible, .secuencia button:visible, .pizarra:visible, .matriz-lago td, .matriz-lago pre, #barras-grupos dd, .ruta-motor > div, .reloj-io").evaluateAll(
      elementos => elementos.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.id || e.textContent.slice(0, 40)));
    assert.deepEqual(recortes, []);
  }

  await ir("tecnologia/");
  if (width < 600) await el("#ejecutar-version").tap();
  else await el("#ejecutar-version").press("Enter");
  await texto("#resultado-version", "874 salidas previstas");
  const version = (await el("#resultado-version strong").innerText()).match(/v(\d+\.\d+\.\d+)/);
  assert(version);
  await comprobarAncho();
  await el('.atajos-tecnicos a[href="#duckdb-2"]').press("Enter");
  await texto(".versiones-motor", "DuckDB " + version[1]);
  await el('.capitulos-lista a[href="#duckdb-2"][aria-current="location"]').waitFor({ state: "attached" });
  await el('#duckdb-2 a[href="#lectura-asincrona"]').press("Enter");
  await texto("#estado-io", "El hilo de CPU espera B.");
  await texto("#estado-io", "procesa B. E/S 1 lee C. E/S 2 lee D.");
  const reloj = el("#tiempo-io");
  for (const [espera, fin, sinDatos] of [[1, 9, 1], [3, 11, 3], [5, 14, 6]]) {
    await el("#latencia-io").selectOption(String(espera));
    const total = 4 * (espera + 2);
    assert.equal(await reloj.getAttribute("max"), String(total));
    assert.deepEqual(await el(".titulo-io span").allTextContents(),
      [`${total} pasos · ${4 * espera} de espera`, `${fin} pasos · ${sinDatos} de espera`]);
    await reloj.press("Home");
    await texto("#estado-io", "El hilo queda libre.");
    for (let t = 1; t <= fin; t++) {
      await reloj.press("ArrowRight");
      if (espera === 5 && t === 9) await texto("#estado-io", "La tarea espera C.");
    }
    await texto("#estado-io p:last-child", "Consulta terminada");
    assert(!((await el("#estado-io p:first-child").innerText()).includes("terminada")));
    await reloj.press("End");
    assert.equal(await el("#estado-io p").filter({ hasText: "Consulta terminada" }).count(), 2);
    await comprobarAncho();
  }
  await el("#reproducir-io").press("Enter");
  await texto("#paso-io", "Paso 1 de 28");
  await el("#reproducir-io").press("Enter");
  await texto("#reproducir-io", "Reproducir");
  await el("#inicio-io").press("Enter");
  assert.equal(await reloj.inputValue(), "0");
  await el('#lectura-asincrona a[href="#benchmark"]').press("Enter");
  await el("#medicion-lecturas").press("Enter");
  await texto("#benchmark details p", "TPC-H");
  await comprobarAncho();
  await el("#medicion-lecturas").press("Enter");
  assert.deepEqual(await el("#barras-grupos dd").allTextContents(),
    ["21.600 MB", "21.400 MB", "20.500 MB", "14.700 MB", "12.800 MB", "12.300 MB"]);
  await el('[name="medida-grupos"]:checked').press("ArrowRight");
  assert.deepEqual(await el("#barras-grupos dd").allTextContents(),
    ["2,74 s", "2,11 s", "2,27 s", "3,69 s", "8,01 s", "25,26 s"]);
  await comprobarAncho();
  await el("#grupos-tiempo").press("ArrowLeft");
  await texto("#lectura-grupos", "12.300 MB");
  for (const [termino, destino] of [["DuckLabs", "ducklabs"], ["ACID", "acid"], ["DuckLake 1.1", "filtros-lago"], ["Iceberg", "decisiones"]]) {
    await page.keyboard.press("Control+k");
    await el('dialog input[type="search"]').fill(termino);
    await page.keyboard.press("Enter");
    await el(`.capitulos-lista a[href="#${destino}"][aria-current="location"]`).waitFor({ state: "attached" });
    await comprobarAncho();
  }
  const marcas = await el(".formatos tbody th a").evaluateAll(enlaces => enlaces.map(enlace => {
    const marca = enlace.firstElementChild;
    return marca instanceof HTMLImageElement ? marca.naturalWidth > 0 : getComputedStyle(marca).backgroundImage !== "none";
  }));
  assert.deepEqual(marcas, [true, true, true, true]);
  await page.keyboard.press("Control+k");
  await el('dialog input[type="search"]').fill("AWS Lambda");
  await el('dialog a[href="#entornos"]').press("Enter");
  await el('.capitulos-lista a[href="#entornos"][aria-current="location"]').waitFor({ state: "attached" });
  await comprobarAncho();

  await ir("tecnologia/#filtros-lago");
  await texto("#resultado-filtros", "54 operaciones");
  for (const [modo, archivos, operaciones, sql] of [
    ["origen", 4, 3015, "origen = 'JFK';"], ["fecha", 6, 150, "WHERE dof"],
    ["alguno", 8, 3111, "OR dof"], ["ambos", 2, 54, "AND dof"],
  ]) {
    const boton = el(`[data-filtro-lago="${modo}"]`);
    if (width < 600) await boton.tap();
    else await boton.press("Enter");
    assert.equal(await boton.getAttribute("aria-pressed"), "true");
    assert.equal(await el("[data-filtro-lago][aria-pressed=true]").count(), 1);
    const filas = await el("#matriz-archivos td:not(.omitido)").allTextContents();
    assert.equal(filas.length, archivos);
    assert.equal(filas.reduce((total, f) => total + parseInt(f), 0), operaciones);
    await texto("#resultado-filtros", archivos + " de 12 archivos");
    await texto("#sql-filtros", sql);
    if (modo === "alguno") await texto("#plan-filtros", "5.758 filas");
    await comprobarAncho();
  }
  await el("#filtros-lago summary").first().press("Enter");
  await el('#filtros-lago a[href="#grupos-parquet"]').press("Enter");
  await el('.capitulos-lista a[href="#benchmark"][aria-current="location"]').waitFor({ state: "attached" });

  await ir("tecnologia/#plan-grupos");
  await texto("#plan-grupos", "A 24");
  const motor = el("#pasos-motor .secuencia-pasos button");
  await motor.first().press("ArrowRight");
  assert(await motor.nth(1).evaluate(b => b === document.activeElement));
  await motor.nth(1).press("End");
  await texto("#operacion-motor", "24 €");
  await comprobarAncho();
  await el('[aria-controls="plan-total"]').press("Enter");
  await texto("#plan-total", "33");
  await el("#pasos-motor .secuencia-reproducir").press("Enter");
  await texto("#pasos-motor .secuencia-reproducir", "Pausar");
  await el("#pasos-motor .secuencia-reproducir").press("Enter");
  await texto("#pasos-motor .secuencia-reproducir", "Reproducir");
  if (width > 600) {
    await motor.nth(4).press("Enter");
    await el("#pasos-motor .secuencia-reproducir").press("Enter");
    await texto("#pasos-motor .secuencia-reproducir", "Repetir");
    await texto("#pasos-motor [aria-current=step]", "Combinar");
    await el("#pasos-motor .secuencia-reproducir").press("Enter");
    await texto("#pasos-motor [aria-current=step]", "Analizar");
    await el('#pasos-motor [aria-label="Paso siguiente"]').press("Enter");
    await texto("#pasos-motor .secuencia-reproducir", "Continuar");
  }

  await ir("tecnologia/#motores");
  const pasosMotores = el("#pasos-motores .secuencia-pasos button");
  await pasosMotores.first().press("ArrowRight");
  for (const [motor, calculo] of [["polars", "Plan de DataFrame"], ["sqlite", "Búsqueda por índice"], ["clickhouse", "Calcula el servidor"]]) {
    const boton = el(`[data-rival="${motor}"]`);
    if (width < 600) await boton.tap();
    else await boton.press("Enter");
    assert.equal(await boton.getAttribute("aria-pressed"), "true");
    await texto("#pasos-motores [aria-current]", "Cálculo");
    await texto(".ruta-motor:first-child [data-activa]", "4 de 25 columnas");
    await texto(".ruta-motor:last-child [data-activa]", calculo);
    await comprobarAncho();
  }
  await pasosMotores.nth(1).press("End");
  assert.deepEqual(await el(".ruta-motor [data-activa] span").allTextContents(), ["13 min y 105 min", "13 min y 105 min"]);
  await el("#pasos-motores .secuencia-reproducir").press("Enter");
  await texto("#pasos-motores [aria-current]", "Datos");
  await el("#pasos-motores .secuencia-reproducir").press("Enter");

  await ir("tecnologia/#flujo-rollback");
  assert.equal(await el("#flujo-rollback").getAttribute("aria-pressed"), "true");
  for (const modo of ["rollback", "escritura", "versiones", "lectura"]) {
    await el("#flujo-" + modo).press("Enter");
    const pasos = el("#pasos-lago .secuencia-pasos button");
    for (let i = 0; i < 6; i++) {
      await pasos.nth(i).press("Enter");
      assert.equal(await pasos.nth(i).getAttribute("aria-current"), "step");
      assert.equal(await el("#pasos-lago [aria-current=step]").count(), 1);
      const lectores = await el("#lectores-lago strong").allTextContents();
      if (modo === "rollback" || modo === "escritura") {
        assert.deepEqual(lectores, i < 2 ? ["105 min", "105 min"] : i < 4 ? ["85 min", "105 min"] :
          ["105 min", modo === "rollback" ? "105 min" : "85 min"]);
      }
      if (modo === "versiones" && i === 4) {
        await texto("#operacion-lago", "VERSION => 1");
        await texto("#filas-lago del", "01:58");
      }
      await comprobarAncho();
    }
  }

  await ir("tecnologia/#motor");
  for (const [pregunta, cantidad] of Object.entries({ par: 2, fases: 2, cobertura: 3, metar: 2, vector: 4 })) {
    await el('[data-consulta="' + pregunta + '"]').press("Enter");
    await el("#guia-pista .secuencia-pasos button").nth(1).press("Enter");
    assert(await el("#guia-sql .linea-activa").count() > 0);
    await el("#guia-ejecutar").press("Enter");
    await texto("#guia-pista [aria-current=step]", cantidad + " filas");
    await comprobarAncho();
  }
  await el("#guia-plan").press("Enter");
  await texto("#guia-pista [aria-current=step]", "Plan");
  await el("#sql-plan .plan-tarjeta").first().waitFor();

  for (const [url, primero, fin] of [["caso/#duckdb", 0, 6], ["laboratorio/#practicar-sql", 6, 15]]) {
    await ir(url);
    await el(".guia-reto summary").press("Enter");
    for (let i = primero; i < fin; i++) {
      await el("#lab-reto").selectOption(String(i));
      await el("#lab-flujo-sql .secuencia-pasos button").nth(1).press("Enter");
      await texto("#lab-flujo-sql", "Objetivo del ejercicio");
      await comprobarAncho();
    }
    await el("#lab-sql").fill("SELECT 1 AS prueba;");
    await el("#lab-ejecutar").press("Enter");
    await texto("#lab-flujo-sql", "1 fila (prueba)");
    await el("#lab-sql").fill("SELECT * FROM tabla_ausente;");
    await texto("#lab-flujo-sql", "Antes de ejecutar");
    await el("#lab-ejecutar").press("Enter");
    await texto("#lab-flujo-sql", "Sin salida");
  }

  await ir("arquitectura/#catalogo");
  for (const [mes, cuenta] of [["todo", 12], ["2026-08", 6], ["2026-09", 6]]) {
    await el("#arquitectura-filtro").selectOption(mes);
    assert.equal(await el("#inventario-lectura [data-leido]").count(), cuenta);
    const filas = await el("#inventario-lectura [data-leido]").allTextContents();
    assert.equal(filas.reduce((total, f) => total + parseInt(f), 0), Number(await el("#archivos-filas").textContent()));
    await el("#pasos-archivos .secuencia-pasos button").last().press("Enter");
    await texto("#pasos-archivos", "DUCKLAKE_SCAN");
    await comprobarAncho();
  }
  assert.deepEqual(errores, []);
  await page.close();
  console.log("Diagramas correctos a", width, "px en tema", colorScheme);
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    await probar(browser, 1366, "light");
    await probar(browser, 320, "dark");
    await probar(browser, 390, "light");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
