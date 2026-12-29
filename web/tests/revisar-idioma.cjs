const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.BASE_URL || "http://localhost:5173/flight-anatomy/";

async function probar(browser) {
  const page = await browser.newPage({ locale: "es-ES", colorScheme: "light", viewport: { width: 320, height: 780 } });
  page.setDefaultTimeout(8000);
  const errores = [];
  page.on("pageerror", e => errores.push(e.message));
  const boton = page.locator("#idioma");
  await page.goto(base + "#primera-consulta");
  await page.locator("#sql-inicio").fill("SELECT 97;");
  await page.locator("#minutero").press("End");
  await page.locator("#tema").press("Enter");
  await page.keyboard.press("Shift+Tab");
  assert(await boton.evaluate(el => document.activeElement === el));
  await page.keyboard.press("Space");
  await page.locator('html[lang="es"] .abrir-busqueda').waitFor();
  assert.equal(page.url(), base + "#primera-consulta");
  assert.equal(await page.locator("#sql-inicio").inputValue(), "SELECT 97;");
  assert.equal(await page.locator("#minutero").inputValue(), "419");

  for (const idioma of ["es", "en"]) {
    for (const ruta of ["", "aprende/", "tecnologia/", "caso/", "arquitectura/", "laboratorio/#f4", "otro-vuelo/"]) {
      await page.goto(base + ruta);
      await page.locator(".abrir-busqueda").waitFor();
      assert.equal(await page.locator("html").getAttribute("lang"), idioma);
      assert.equal(await boton.getAttribute("lang"), idioma === "es" ? "en" : "es");
      assert.equal(await boton.getAttribute("aria-label"), idioma === "es" ? "Switch to English" : "Cambiar a español");
      assert.equal(await page.locator("#paginas a").count(), 7);
      assert.equal(await page.locator("#tema").getAttribute("aria-pressed"), "true");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, ruta);
      assert.doesNotMatch(await page.locator("body").innerText(), /\{\{|\}\}/);
    }
    if (idioma === "es") {
      await boton.press("Enter");
      await page.locator('html[lang="en"] .abrir-busqueda').waitFor();
    }
  }
  assert.deepEqual(errores, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    await probar(browser);
    console.log("Cambio de idioma y navegación correctos en las siete páginas");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
