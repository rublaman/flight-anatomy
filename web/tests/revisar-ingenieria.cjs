const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.BASE_URL || "http://127.0.0.1:5173/flight-anatomy/";
const ensayos = [
  ["avisos", 1, 1, [/2 .*0.*(Aceptado|Accepted)/, /3 .*WX/, /4 .*"0"/, /5 .*"5"/]],
  ["auditoria", 1, 0, [/ROLLBACK.*10 min.*0/, /ROLLBACK.*10 min.*0/, /ROLLBACK.*10 min.*0/, /COMMIT.*14 min.*1/, /COMMIT.*14 min.*1/]],
  ["esquema", 0, 1, [/C3.*0 \/ 4/, /C4.*1 \/ 4/, /C2.*37 min/]],
  ["compactacion", 1, 0, [/C5.*37 min · 2/, /C4.*37 min · 3/, /C2.*37 min · 2/]],
  ["similares", 0, 2, [/B6423.*1 \+ 1 \+ 1 = 3 min/, /AA300.*11 \+ 10 \+ 1 = 22 min/]],
];

async function probar(browser, width, idioma, colorScheme) {
  const page = await browser.newPage({ viewport: { width, height: 860 }, colorScheme,
    hasTouch: width < 600, isMobile: width < 600, reducedMotion: "reduce" });
  page.setDefaultTimeout(6000);
  const errores = [];
  page.on("pageerror", e => errores.push(e.message));
  const q = s => page.locator(s);
  const pulsar = s => q(s).press("Enter");
  const elegir = (s, v) => q(s).selectOption(String(v));
  const texto = (s, patron) => q(s).filter({ hasText: patron }).waitFor();
  const ancho = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  const ir = id => page.goto(base + "laboratorio/?lang=" + idioma + "#" + id);
  let fallo = "", solicitudes = 0;
  await page.route("**/capturas/ingenieria.json", async route => {
    solicitudes++;
    if (fallo === "404") return route.fulfill({ status: 404 });
    const json = await (await route.fetch()).json();
    if (fallo === "origen") json.copia.entrada = "otro";
    if (fallo === "medida") delete json.similares.casos[0].vecinos[0][6];
    await route.fulfill({ json });
  });
  await page.route("**/datos/vuelos.parquet", route =>
    fallo === "parquet" ? route.fulfill({ body: "otro" }) : route.continue());
  await page.route("**/datos/manifest.json", async route => {
    if (fallo !== "ruta" && fallo !== "mes") return route.continue();
    const json = await (await route.fetch()).json();
    if (fallo === "ruta") json.ruta.destino = "ORD";
    else json.ventana.fin_exclusivo = "2026-11-01";
    return route.fulfill({ json });
  });
  await ir("avisos");
  await pulsar("#avisos-leer");
  await texto("#avisos-estado", /predicción|prediction/);
  assert.equal(solicitudes, 0);
  for (const [id, razon, variante, casos] of ensayos) {
    await ir(id);
    const pref = "#" + id;
    const campo = nombre => pref + "-" + nombre;
    const estado = campo("estado");
    const leer = campo("leer");
    await elegir(campo("prever"), id === "avisos" ? 1 : 0);
    if (id === "similares") {
      for (fallo of ["404","origen","medida","parquet","ruta","mes"]) {
        await pulsar(leer);
        await texto(estado, /no disponible|unavailable|no coincide|does not match/);
        assert(await q(campo("cierre")).isHidden());
      }
      fallo = "";
    }
    for (const [i, esperado] of casos.entries()) {
      if (i) await elegir(campo("caso"), i);
      assert(await q(campo("cierre")).isHidden());
      assert.equal(await q(campo("datos")).textContent(), "");
      if (width < 600) await q(leer).tap();
      else await pulsar(leer);
      await texto(estado, esperado);
      if (id === "compactacion") await texto("#compactacion-datos", /F1.*F4.*F5/s);
      if (id === "similares" && i === 0) await texto("#similares-datos", /DL713.*DL742/s);
      await ancho();
      if (i === 0) {
        await pulsar(campo("datos") + " summary");
        await ancho();
        if (process.env.CAPTURAS) await q(pref).screenshot({ path: "output/playwright/" + id + width + ".png" });
        await pulsar(campo("datos") + " summary");
      }
    }
    const veredicto = pref + " .hist-veredicto";
    await elegir(campo("razon"), 1 - razon);
    await elegir(campo("variante"), variante);
    await q(campo("nota")).fill("Evidencia · " + id);
    await pulsar(pref + " .primary");
    await texto(veredicto, /Revisa|Review/);
    await elegir(campo("razon"), razon);
    await elegir(campo("variante"), (variante + 1) % 2);
    await pulsar(pref + " .primary");
    await texto(veredicto, /variante|new case/);
    await elegir(campo("variante"), variante);
    await pulsar(pref + " .primary");
    await texto(veredicto, /Correct/);
    await elegir(campo("prever"), "");
    await texto(veredicto, /Correct/);
    assert(await q(campo("cierre")).isVisible());
    await elegir(campo("prever"), id === "avisos" ? 1 : 0);
    await pulsar(campo("datos") + " summary");
    await texto(veredicto, /Correct/);
    await elegir(campo("caso"), 0);
    assert.equal(await q(campo("nota")).inputValue(), "");
    assert.equal(await q(veredicto).textContent(), "");
    assert(await q(campo("nota")).isDisabled());
  }
  await pulsar("#similares-leer");
  await texto("#similares-estado", /B6423/);
  await q("#similares-nota").fill("3 min");
  await ir("avisos");
  await ir("similares");
  await texto("#similares-estado", /B6423/);
  assert.equal(await q("#similares-nota").inputValue(), "3 min");
  await pulsar("#similares button[type=reset]");
  await ir("avisos");
  await page.reload();
  await q("#avisos-prever").waitFor();
  assert.equal(await q("#avisos-prever").inputValue(), "1");
  await ir("similares");
  assert.equal(await q("#similares-prever").inputValue(), "");
  await ir("m7");
  const decisiones = q("#tabla-m7 select");
  async function revisar() {
    await decisiones.nth(0).selectOption("propuesta");
    await decisiones.nth(1).selectOption("actual");
    await q("#motivo-m7").fill("A12 + Operations");
    await pulsar("#revisar-m7");
    assert(await q("#publicar-m7").isEnabled());
  }
  await elegir("#prediccion-m7", "si");
  await revisar();
  await pulsar("#aviso-m7");
  assert(await q("#publicar-m7").isDisabled());
  await texto("#version-m7", /v7 → v8.*D02/);
  await pulsar("#cancelar-m7");
  await texto("#respuesta-m7", /D02/);
  await page.reload();
  await texto("#version-m7", /v7 → v8.*D02/);
  await revisar();
  await pulsar("#publicar-m7");
  await texto("#version-m7", /D02.*v9/);
  await texto("#salida-m7", /A12.*D02/s);
  await elegir("#variante-m7", "leer");
  await q("#conclusion-m7").fill("v8 D02");
  await pulsar("#cierre-m7 button");
  await texto("#resultado-m7", /Correct/);
  await ancho();
  await pulsar('#m7 a[href*="conflicto=archivo"]');
  await texto("#carrera-resultado", /norte.parquet/);
  assert.deepEqual(errores, []);
  console.log("Ingeniería ·", width, idioma, colorScheme);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    await probar(browser, 1366, "es", "light");
    await probar(browser, 390, "en", "dark");
    await probar(browser, 320, "es", "dark");
  } finally { await browser.close(); }
})();
