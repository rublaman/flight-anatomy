const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.BASE_URL || "http://127.0.0.1:5173/flight-anatomy/";

async function probar(browser, width, idioma, colorScheme) {
  const page = await browser.newPage({ viewport: { width, height: 820 }, colorScheme,
    hasTouch: width < 600, isMobile: width < 600, reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const errores = [];
  let fallo = "", archivos = 0;
  page.on("pageerror", e => errores.push(e.message));
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(base).origin) {
      errores.push(url.origin);
      return route.abort();
    }
    if (url.pathname.endsWith("/datos/vuelos.parquet")) {
      archivos++;
      if (fallo === "archivo") return route.fulfill({ body: "alterado" });
    }
    if (url.pathname.endsWith("/datos/manifest.json") && fallo) {
      const json = await (await route.fetch()).json();
      if (fallo === "version") json.snapshots.id++;
      if (fallo === "medida") delete json.recuentos.cobertura_fases.aire.validas;
      return route.fulfill({ json });
    }
    return route.continue();
  });
  const q = s => page.locator(s);
  const ir = id => page.goto(base + "arquitectura/?lang=" + idioma + "&mes=2026-08#" + id);
  const elegir = (s, v) => q(s).selectOption(v);
  const pulsar = s => q(s).press("Enter");
  const texto = async (s, patron) => assert.match(await q(s).innerText(), patron, s);
  const ancho = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  const captura = async s => {
    if (process.env.CAPTURAS) await q("#" + s).screenshot({ path: "output/playwright/" + s + width + ".png" });
  };
  async function comprobar(id, error, razon, variante) {
    const pref = "#" + id;
    const boton = pref + " [type=submit]";
    const estado = pref + " .hist-veredicto";
    await elegir(pref + "-razon", error);
    await elegir(pref + "-variante", variante);
    await q(pref + "-nota").fill("DL752 · 2");
    await pulsar(boton);
    await texto(estado, /Revisa|Review/);
    await elegir(pref + "-razon", razon);
    await elegir(pref + "-variante", id === "athena" ? "varios" : "35");
    await pulsar(boton);
    await texto(estado, /variante|new case/);
    await elegir(pref + "-variante", variante);
    await pulsar(boton);
    await texto(estado, /Correct/);
    await ancho();
  }

  await ir("athena");
  await q("#athena-ejecutar").waitFor();
  await pulsar("#athena-ejecutar");
  await texto("#athena-estado", /predicción|prediction/);
  await elegir("#athena-prever", "imposible");
  async function simular(patron) {
    assert(await q("#athena-cierre").isHidden());
    if (width < 600) await q("#athena-ejecutar").tap();
    else await pulsar("#athena-ejecutar");
    await texto("#athena-estado", patron);
    await ancho();
  }
  await simular(/un trabajador|one worker/);
  await texto("#athena-contraste", /difiere|differs/);
  await elegir("#athena-fuente", "lago");
  await simular(/ATTACH.*snapshot 7/);
  await texto("#athena-contraste", /coincide|matches/);
  await elegir("#athena-fuente", "archivo");
  await simular(/Incompatible.*Pages/);
  await elegir("#athena-fuente", "glue");
  await simular(/puede distribuirse|may distribute/);
  await elegir("#athena-tope", "4");
  await simular(/un trabajador|one worker/);
  await elegir("#athena-tope", "8");
  await simular(/puede distribuirse|may distribute/);
  await elegir("#athena-consulta", "asof");
  await simular(/un trabajador.*ASOF JOIN|one worker.*ASOF JOIN/);
  await texto("#athena-modelo", /ASOF LEFT JOIN/);
  await texto("#athena-contraste", /2026-09-18 → 2026-09-17.*2026-09-25 → 2026-09-24/);
  await comprobar("athena", "equipo", "remoto", "uno");
  await elegir("#athena-prever", "uno");
  await texto("#athena-contraste", /coincide|matches/);
  await texto("#athena .hist-veredicto", /Correct/);
  await q("#athena .secuencia-pasos button").first().press("ArrowRight");
  await texto("#athena .ruta-motor [data-activa]", /Athena/);
  await texto("#athena .hist-veredicto", /Correct/);
  await captura("athena");
  await elegir("#athena-motor", "local");
  assert.equal(await q("#athena-nota").inputValue(), "");
  await simular(/ASOF JOIN/);
  await texto("#athena .secuencia-detalle", /CSV/);
  await elegir("#athena-fuente", "s3");
  await simular(/local/i);
  await elegir("#athena-fuente", "lago");
  await simular(/local/i);
  await elegir("#athena-motor", "web");
  await simular(/Incompatible/);
  assert(await q("#athena-tope").isDisabled());
  await elegir("#athena-fuente", "archivo");
  await simular(/local/i);
  await texto("#athena .ruta-motor", /20.235 bytes/);
  await q("#athena-nota").fill("Wasm");
  assert.equal(archivos, 0);

  await ir("coste-athena");
  const calcular = () => pulsar("#coste-athena-ejecutar");
  const estado = "#coste-athena-estado";
  const salida = "#coste-athena-salida";
  await calcular();
  await texto(estado, /predicción|prediction/);
  await elegir("#coste-athena-prever", "DpuCount");
  await elegir("#coste-metrica", "DpuCount");
  await calcular();
  await texto(estado, /DpuCount.*DpuConsumedInMillis/);
  assert(await q(salida).isHidden());
  await elegir("#coste-metrica", "DpuConsumedInMillis");
  await elegir("#coste-datos", "pendiente");
  await calcular();
  await texto(estado, /Pendiente|Pending/);
  assert(await q(salida).isHidden());
  await calcular();
  await texto(estado, /0[.,]00077778 USD/);
  await texto(salida, /Sin dato|Unknown/);
  await texto("#coste-athena-contraste", /difiere|differs/);
  await comprobar("coste-athena", "bytes", "pico", "70");
  await captura("coste-athena");
  for (const [campo, valor] of [["veces", "0"], ["veces", "1.5"], ["veces", "1.000"], ["ms", "8,000"], ["ms", "-1"], ["ms", "1e5"], ["tarifa", ""], ["tarifa", "0"], ["solicitudes", "-1"]]) {
    const input = q("#coste-" + campo);
    const original = await input.inputValue();
    await input.fill(valor);
    assert(await q(salida).isHidden());
    assert.equal(await q("#coste-athena-nota").inputValue(), "");
    await calcular();
    await texto(estado, /enteros|whole/);
    await input.fill(original);
  }
  await q("#coste-ms").fill("");
  await calcular();
  await texto(estado, /Pendiente|Pending/);
  await q("#coste-ms").fill("0");
  await calcular();
  await texto(estado, /≈ 0 USD/);
  await q("#coste-ms").fill("8000");
  await q("#coste-veces").fill("1000");
  await q("#coste-almacen").fill("1,2");
  await q("#coste-solicitudes").fill("0.30");
  await calcular();
  await texto(salida, /0[.,]77777778 USD/);
  await texto(salida, /2[.,]27777778 USD/);
  await q("#coste-athena-nota").fill("USD");
  await q("#coste-veces").fill("2");
  await page.reload();
  await calcular();
  assert.equal(await q("#coste-athena-nota").inputValue(), "");
  await q("#coste-veces").fill("1000");
  await calcular();
  await ancho();
  await pulsar("#athena-ejecutar");
  assert.equal(await q("#athena-nota").inputValue(), "Wasm");
  await pulsar("#athena [type=reset]");
  assert.equal(await q("#athena-prever").inputValue(), "");
  await texto(salida, /2[.,]27777778 USD/);
  await ir("ensayo-athena");
  await page.reload();
  assert.equal(await q("#coste-veces").inputValue(), "1000");
  assert(await q(salida).isHidden());
  await pulsar("#coste-athena [type=reset]");
  assert.equal(await q("#coste-veces").inputValue(), "1");
  await pulsar("#ensayo-athena summary");
  for (fallo of ["", "version", "medida", "archivo", ""]) {
    await pulsar("#ensayo-verificar");
    await q("#ensayo-estado").filter({ hasText: fallo ? /incompatible/ : /SHA-256/ }).waitFor();
    assert.equal(await q("#ensayo-datos").isHidden(), !!fallo);
    if (fallo) assert.equal(await q("#ensayo-ficha").getAttribute("href"), null);
  }
  await texto("#ensayo-sql", /874.*874.*869.*869.*869/);
  const ficha = decodeURIComponent(await q("#ensayo-ficha").getAttribute("href"));
  assert.match(ficha, /2026-09-25.*6300000000.*18360000000.*480000000/);
  assert.match(ficha, /s3:.*<database>.*DpuConsumedInMillis/s);
  const [descarga] = await Promise.all([page.waitForEvent("download"), pulsar("#ensayo-ficha")]);
  assert.equal(descarga.suggestedFilename(), "athena-dl752-2026-09.txt");
  assert.equal(await descarga.failure(), null);
  await ancho();
  assert.deepEqual(errores, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    await probar(browser, 1280, "es", "light");
    await probar(browser, 390, "es", "dark");
    await probar(browser, 320, "en", "dark");
    console.log("Athena · simulación, consumo, paridad local y recuperación sin peticiones externas");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
