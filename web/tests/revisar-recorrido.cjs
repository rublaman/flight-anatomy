// Con Vite activo y las dependencias de web instaladas.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.BASE_URL || "http://localhost:5173/flight-anatomy/";

async function probar(browser, width, height, colorScheme, ingles = false) {
  const errores = [];
  const page = await browser.newPage({
    viewport: { width, height }, locale: "es-ES", colorScheme,
    hasTouch: width < 600, isMobile: width < 600, reducedMotion: "reduce",
  });
  if (!ingles) await page.addInitScript(() => localStorage.setItem("flight-anatomy-idioma", "es"));
  page.setDefaultTimeout(12000);
  page.on("pageerror", e => errores.push(e.message));
  const motores = new Set();
  let solicitaPlotly = false;
  page.context().on("request", solicitud => {
    const ruta = new URL(solicitud.url()).pathname;
    if (/\/duckdb-(eh|mvp)[^/]*\.wasm$/.test(ruta)) motores.add(ruta);
    if (/\/plotly[^/]*\.js$/.test(ruta)) solicitaPlotly = true;
  });
  const el = selector => page.locator(selector);
  const ir = async ruta => {
    await page.goto(base + ruta);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator("html").getAttribute("lang"), ingles ? "en" : "es");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, ruta);
  };
  const texto = (selector, fragmento) => el(selector).filter({ hasText: fragmento }).first().waitFor();
  await ir("");
  if (ingles) {
    assert.equal(await el(".brand").innerText(), "Anatomy of a Flight");
    assert.equal(await el("#idioma + #tema").count(), 1);
    assert.equal(await el("#idioma").innerText(), "ES");
  }
  assert(await page.evaluate(() => Array.from(document.fonts).some(fuente =>
    fuente.family === "Instrument Sans Variable" && fuente.status === "loaded")));
  const portada = () => el(".portada").evaluate(e => getComputedStyle(e, "::before").backgroundImage);
  const imagen = await portada();
  await el("#tema").press("Enter");
  assert.notEqual(await portada(), imagen);
  await el("#tema").press("Enter");

  const minuto = el("#minutero");
  assert.equal(await minuto.inputValue(), "80");
  for (const [id, valor] of [["siguiente-hito", "105"], ["anterior-hito", "13"], ["volver-80", "80"]]) {
    await el("#" + id).press("Enter");
    assert.equal(await minuto.inputValue(), valor);
  }
  await minuto.press("End");
  assert.equal(await minuto.inputValue(), "419");
  await minuto.press("Home");
  assert.equal(await minuto.inputValue(), "0");
  for (const [fuente, opcion, dato] of [[0, 1, "20:33"], [1, 1, ingles ? "38 knots" : "38 nudos"], [2, 0, "ground"]]) {
    await el("#fuentes-raw button").nth(fuente).click();
    await el("#respuestas-raw button").nth(opcion).click();
    await texto("#respuesta-raw", dato);
  }
  await el("#fuentes-raw button").first().click();
  await el("#vistas-raw button").last().click();
  await texto("#respuesta-raw", "20:33");
  await el("#sql-inicio").press("Control+Enter");
  await texto("#estado-inicio", "874");
  await el("#siguiente-inicio").click();
  const borrador = (await el("#sql-inicio").inputValue()).replace("LIMIT 5", "LIMIT 3");
  await el("#sql-inicio").fill(borrador);
  await el("#ejecutar-inicio").click();
  await el("#resultado-inicio tbody").waitFor();
  assert.equal(await el("#resultado-inicio tbody tr").count(), 3);
  for (const esperado of ["869", ingles ? "92 more minutes" : "92 minutos"]) {
    await el("#siguiente-inicio").click();
    await el("#ejecutar-inicio").click();
    await texto("#estado-inicio", esperado);
  }
  await el("#ejemplo-inicio").selectOption({ index: 1 });
  assert.equal(await el("#sql-inicio").inputValue(), borrador);
  await el("#sql-inicio").fill("SELECT inexistente FROM 'vuelos.parquet';");
  await el("#ejecutar-inicio").click();
  await texto("#estado-inicio", ingles ? "column «inexistente»" : "columna «inexistente»");
  await el("#restaurar-inicio").click();
  assert.match(await el("#sql-inicio").inputValue(), /LIMIT 5/);

  if (width < 600) await el(".abrir-busqueda").tap();
  else await page.keyboard.press("Control+k");
  const campo = el(".busqueda input");
  assert(await campo.evaluate(e => e === document.activeElement));
  await campo.fill(ingles ? "catalog" : "catalogo");
  await campo.press("ArrowDown");
  await el(".busqueda a:focus").waitFor();
  await page.keyboard.press("ArrowUp");
  assert(await campo.evaluate(e => e === document.activeElement));
  await page.keyboard.press("Escape");
  await el(".busqueda").waitFor({ state: "hidden" });
  await page.keyboard.press("Control+k");
  await campo.fill(ingles ? "minute 80" : "minuto 80");
  await campo.press("Enter");
  await page.waitForURL(base + "#dos-vuelos");
  await page.keyboard.press("Control+k");
  await campo.fill(ingles ? "What is Parquet?" : "¿Qué es Parquet?");
  await campo.press("Enter");
  await page.waitForURL(base + "tecnologia/#parquet");

  await ir("aprende/");
  await texto("#mini-resultado", "16 min");
  await el(".opciones-media button").last().click();
  await el("#probar-media").click();
  await texto("#mini-resultado", ingles ? "6.67" : "6,67");
  await el("#sin-medida").check();
  await texto("#lectura-grupos", "ID 3");
  await ir("tecnologia/");
  await el('button[aria-controls="plan-grupos"]').click();
  await el("#plan-grupos").waitFor();

  await ir("caso/#horarios");
  assert.equal(await el(".trayecto").count(), 2);
  await texto("#resumen", "97 min");
  assert.equal(solicitaPlotly, false, "Horarios no necesita descargar Plotly");
  await el(".tramos button").nth(1).click();
  await texto("#cuenta strong", "= 7 min");
  await el("#hora-utc").check();
  await el("#rastrear").click();
  await texto("#arquitectura-progreso", ingles ? "1 of 7" : "1 de 7");
  await el("#mapa-siguiente").press("Enter");
  await texto("#arquitectura-progreso", ingles ? "2 of 7" : "2 de 7");
  await el("#mapa-anterior").press("Enter");
  await texto("#arquitectura-progreso", ingles ? "1 of 7" : "1 de 7");
  await el("#arquitectura-detalle-activo").click();
  await page.waitForFunction(() => {
    const destino = document.querySelector(":target")?.getBoundingClientRect();
    return destino && destino.top >= 0 && destino.top < innerHeight;
  });
  await el("#mapa-horarios").click();
  await texto("#cuenta strong", "= 7 min");
  assert(await el("#hora-utc").isChecked());
  await el("#intercambiar").click();
  await texto("#resumen", ingles ? "97 min less" : "97 min menos");
  await page.reload();
  await texto("#resumen", ingles ? "97 min less" : "97 min menos");
  assert.equal(await el("#vuelo-a").inputValue(), new URL(page.url()).searchParams.get("a"));
  assert.equal(await el("#vuelo-b").inputValue(), new URL(page.url()).searchParams.get("b"));
  assert.equal(new URL(page.url()).searchParams.get("tramo"), "1");
  if (ingles) {
    const url = page.url();
    const tema = await el("html").getAttribute("data-tema");
    for (const [idioma, marca, resumen] of [
      ["es", "Anatomía de un vuelo", "97 min menos"],
      ["en", "Anatomy of a Flight", "97 min less"],
    ]) {
      if (width < 600) await el("#idioma").tap();
      else await el("#idioma").press("Enter");
      await el('html[lang="' + idioma + '"] .abrir-busqueda').waitFor();
      await texto("#resumen", resumen);
      assert.equal(page.url(), url);
      assert.equal(await el("html").getAttribute("data-tema"), tema);
      assert.equal(await el(".brand").innerText(), marca);
      assert((await page.title()).includes(marca));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await page.reload();
      await texto("#resumen", resumen);
    }
  }
  await el("#grafico").scrollIntoViewIfNeeded();
  const barras = el("#grafico .barlayer .point");
  await barras.nth(5).waitFor();
  assert.deepEqual(await barras.allTextContents(), ["105", "306", "8", "13", "299", "10"]);
  assert(solicitaPlotly);
  assert.equal(motores.size, 1, "Solo se necesita una variante de DuckDB-Wasm");

  await ir("laboratorio/#sql-libre");
  await el("#lab-ejemplo").selectOption({ index: 1 });
  await el("#lab-cargar-ejemplo").click();
  const csv = el("#lab-csv");
  for (const total of ["2", "3"]) {
    if (total === "3") await csv.fill((await csv.inputValue()).replace("DL752", "DL900"));
    await el("#lab-ejecutar").click();
    await texto("#lab-sql-resultados td:last-child", total);
    assert.deepEqual(await el("#lab-sql-resultados tbody td").allTextContents(), ["3", total]);
    await texto("#lab-sql-resultados .lectura-ejemplo", "COUNT(DISTINCT vuelo)");
  }
  await ir("otro-vuelo/");
  await el("#consulta-final").fill("SELECT vuelo, dia FROM vuelos WHERE dia = 18;");
  await el("#prueba-sql button[type=submit]").click();
  await page.waitForFunction(() => document.querySelector("#progreso-reto").value === 1);
  assert.match(await el("#continuar-reto").getAttribute("href"), /#prueba-vuelos$/);
  await el("#consulta-final").fill("");
  await page.waitForFunction(() => document.querySelector("#progreso-reto").value === 0);
  assert.deepEqual(errores, []);
  await page.close();
  console.log("Recorrido correcto en", ingles ? "inglés" : "español", "a", width, "px en tema", colorScheme);
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    await probar(browser, 1440, 900, "light", true);
    await probar(browser, 390, 844, "dark", true);
    await probar(browser, 1440, 900, "light");
    await probar(browser, 390, 844, "dark");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
