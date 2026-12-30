const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.BASE_URL || "http://127.0.0.1:5173/flight-anatomy/";

const ensayos = [
  ["frozen", "ok", "formato", "rango", "filas", "peso", "aplazar", [/SHA-256/, /999.*64–67/s]],
  ["quack", "105", "servidor", "cliente", "todas", "una", "descartar", [/118/, /1086/]],
  ["dbt", "1", "limpia", "test", "no", "si", "adoptar", [/916.*876.*874.*869/s, /clave_repetida.*hito_huerfano/s, /916.*876.*874.*869/s]],
];

async function probar(browser, width, idioma, colorScheme) {
  const page = await browser.newPage({ viewport: { width, height: 820 }, colorScheme,
    hasTouch: width < 600, isMobile: width < 600, reducedMotion: "reduce" });
  page.setDefaultTimeout(6000);
  const errores = [];
  let fallo = "", lecturas = 0;
  page.on("pageerror", e => errores.push(e.message));
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(base).origin) {
      errores.push(url.origin);
      return route.abort();
    }
    if (/\/capturas\/(frozen|quack|dbt)\.json$/.test(url.pathname)) {
      lecturas++;
      if (fallo === "404") return route.fulfill({ status: 404 });
      if (fallo === "captura") {
        const json = await (await route.fetch()).json();
        json.duckdb = "otra";
        return route.fulfill({ json });
      }
    }
    if (fallo === "archivo" && url.pathname.endsWith("/vuelos.parquet")) return route.fulfill({ body: "otro" });
    if (fallo === "agosto" && url.pathname.endsWith("/2026-08/hitos.parquet")) return route.fulfill({ body: "otro" });
    if (fallo === "snapshot" && url.pathname.endsWith("/manifest.json")) {
      const json = await (await route.fetch()).json();
      json.snapshots.id++;
      return route.fulfill({ json });
    }
    return route.continue();
  });
  const q = s => page.locator(s);
  const ir = id => page.goto(base + "arquitectura/?lang=" + idioma + "#" + id);
  const ancho = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  await ir("frozen");
  await q("#frozen-ejecutar").press("Enter");
  await q("#frozen-estado").filter({ hasText: /predicción|prediction/ }).waitFor();
  assert.equal(lecturas, 0);
  for (const [id, prediccion, razon, error, variante, incorrecta, decision, casos] of ensayos) {
    await ir(id);
    const campo = nombre => q("#" + id + "-" + nombre);
    const leer = () => width < 600 ? campo("ejecutar").tap() : campo("ejecutar").press("Enter");
    const comprobar = async patron => {
      await q("#" + id + " [type=submit]").press("Enter");
      await q("#" + id + " .hist-veredicto").filter({ hasText: patron }).waitFor();
    };
    await campo("prever").selectOption(prediccion);
    for (const [i, patron] of casos.entries()) {
      await campo("caso").selectOption(String(i));
      assert(await campo("cierre").isHidden());
      await leer();
      await campo("salida").filter({ hasText: patron }).waitFor();
      if (id === "frozen") {
        assert.match(await campo("salida").innerText(), /sin dato|no data/);
        assert.match(await campo("salida").innerText(), /16384 bytes/);
      }
      if (id === "quack") {
        const tablas = campo("salida").locator("table");
        const filas = await tablas.first().locator("tbody tr").allTextContents();
        assert.equal(filas.length, 3);
        assert.equal(new Set(filas.map(f => f.replace(/Local|Quack [12]/, ""))).size, 1);
        for (const celda of await tablas.last().locator("tbody td:not(:first-child)").allTextContents()) assert(Number(celda) > 0);
      }
      await campo("salida").locator("summary").press("Enter");
      await ancho();
      await campo("salida").locator("summary").press("Enter");
    }
    assert.match(await campo("contraste").innerText(), /difiere|differs/);
    await campo("razon").selectOption(error);
    await campo("variante").selectOption(variante);
    await campo("decision").selectOption(decision);
    await campo("nota").fill("BTS · " + id);
    await comprobar(/Revisa|Review/);
    await campo("razon").selectOption(razon);
    await campo("variante").selectOption(incorrecta);
    await comprobar(/variante|new case/);
    await campo("variante").selectOption(variante);
    await comprobar(/Decisión del piloto|Pilot decision/);
    const previas = lecturas;
    await campo("prever").selectOption(({ frozen: "bloqueo", quack: "1086", dbt: "0" })[id]);
    assert.match(await campo("contraste").innerText(), /coincide|matches/);
    assert.equal(lecturas, previas);
    assert.equal(await campo("nota").inputValue(), "BTS · " + id);
    assert(await campo("salida").isVisible());
    await campo("salida").locator("summary").press("Enter");
    assert.match(await q("#" + id + " .hist-veredicto").innerText(), /Correct/);
    for (fallo of ["captura", "404", "snapshot", "archivo", ...(id === "dbt" ? ["agosto"] : [])]) {
      await leer();
      await campo("estado").filter({ hasText: /incompatible/ }).waitFor();
      assert(await campo("salida").isHidden());
      assert.equal(await campo("salida").textContent(), "");
      assert(await campo("nota").isDisabled());
    }
    fallo = "";
    await leer();
    await campo("cierre").waitFor();
    assert.equal(await campo("nota").inputValue(), "BTS · " + id);
    await ancho();
  }
  await page.reload();
  await q("#dbt-ejecutar").waitFor();
  assert(await q("#dbt-salida").isHidden());
  assert.equal(await q("#dbt-nota").inputValue(), "BTS · dbt");
  await q("#dbt-ejecutar").press("Enter");
  await q("#dbt-cierre").waitFor();
  await q("#dbt-caso").selectOption("1");
  assert.equal(await q("#dbt-nota").inputValue(), "");
  assert.equal(await q("#dbt-decision").inputValue(), "");
  assert(await q("#dbt-salida").isHidden());
  await q("#quack [type=reset]").press("Enter");
  assert.equal(await q("#quack-prever").inputValue(), "");
  assert.equal(await q("#frozen-nota").inputValue(), "BTS · frozen");
  await page.keyboard.press("Control+k");
  await q(".busqueda input").fill("5.2");
  await q(".busqueda input").press("Enter");
  await page.waitForURL("**#quack");
  assert.deepEqual(errores, []);
  await page.close();
  console.log("Frozen, Quack y dbt ·", width, idioma, colorScheme);
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    await probar(browser, 1366, "es", "light");
    await probar(browser, 390, "en", "dark");
    await probar(browser, 320, "es", "dark");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
