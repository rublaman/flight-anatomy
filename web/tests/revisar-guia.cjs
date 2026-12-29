// Con Vite activo y las dependencias de web instaladas.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE_URL || "http://localhost:5173/flight-anatomy/";

async function probar(browser, width, height, colorScheme) {
  const page = await browser.newPage({ viewport: { width, height }, colorScheme, reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("flight-anatomy-idioma", "es"));
  page.setDefaultTimeout(6000);
  const boton = page.locator(".capitulos-abrir");
  const lista = page.locator(".capitulos-lista");
  const marcado = lista.locator("a[aria-current=location]");
  const movil = width < 1200;

  async function comprobar(id) {
    await lista.locator(`a[href="#${id}"][aria-current=location]`).waitFor({ state: "attached" });
    assert.equal(await marcado.count(), 1);
    assert.equal(await page.locator(".capitulos-actual").textContent(), await marcado.textContent());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    if (movil) await boton.press("Enter");
    // El panel se ajusta al abrirse y deja a la vista la fila completa.
    await page.waitForFunction(() => {
      const lista = document.querySelector(".capitulos-lista");
      const actual = lista.querySelector("a[aria-current]")?.getBoundingClientRect();
      const rect = lista.getBoundingClientRect();
      return actual?.height && actual.top >= rect.top - 1 && actual.bottom <= Math.min(innerHeight, rect.bottom) + 1;
    });
    assert.equal(await marcado.getAttribute("href"), "#" + id);
  }

  await page.goto(base + "tecnologia/#ducklake");
  assert.equal(await boton.isVisible(), movil);
  await comprobar("ducklake");
  if (movil) {
    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");
    assert(await boton.evaluate(el => el === document.activeElement));
    assert.equal(await boton.getAttribute("aria-expanded"), "false");
    await comprobar("ducklake");
  }
  await lista.locator('a[href="#local"]').press("Enter");
  await comprobar("local");
  await lista.locator('a[href="#indices"]').press("Enter");
  await comprobar("indices");
  if (movil) await page.keyboard.press("Escape");

  // El índice también sigue la lectura cuando el fragmento de la URL no cambia.
  await page.locator("#ducklake").evaluate(el => el.scrollIntoView());
  await comprobar("ducklake");
  await page.close();
  console.log("Índice correcto a", width, "px en tema", colorScheme);
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    await probar(browser, 1366, 768, "dark");
    await probar(browser, 1200, 620, "light");
    await probar(browser, 844, 390, "dark");
    await probar(browser, 390, 720, "dark");
    await probar(browser, 320, 568, "light");
  } finally {
    await browser.close();
  }
})();
