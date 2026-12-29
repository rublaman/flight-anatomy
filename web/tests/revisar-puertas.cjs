// Con Vite activo y las dependencias de web instaladas.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = new URL("laboratorio/", process.env.BASE_URL || "http://localhost:5173/flight-anatomy/").href;

async function probar(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("flight-anatomy-idioma", "es"));
  page.setDefaultTimeout(5000);
  const errores = [];
  page.on("pageerror", error => errores.push(error.message));
  const q = selector => page.locator(selector);
  const pulsar = id => q("#" + id).press("Enter");
  const decidir = (id, fuente) => page.getByLabel("Decisión para el id " + id).selectOption(fuente);
  const captura = async id => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    if (process.env.CAPTURAS) await q("#" + id).screenshot({
      path: "output/playwright/" + id + "-" + width + ".png",
      style: ".masthead,.capitulos{visibility:hidden!important}",
    });
  };
  await page.goto(base + "#f7");
  await q("#prever-f7").selectOption("0");
  await pulsar("aplicar-f7");
  await q("#pendientes-f7").check();
  assert.equal(await q("#tabla-f7 td.vacia").count(), 4);
  await captura("f7");
  await page.reload();
  await q("#tabla-f7 td.asignada").first().waitFor();
  assert.equal(await q("#pendientes-f7").isChecked(), true);
  await page.reload();
  await q("#tabla-f7 td.asignada").first().waitFor();
  await pulsar("descartar-f7");
  assert.equal(await q("#tabla-f7 td.vacia").count(), 6);
  await q('#f7 a[href="#m7"]').press("Enter");
  await q("#m7").waitFor();
  if (width === 390) await pulsar("tema");
  await decidir(1, "propuesta");
  await pulsar("orden-m7");
  await decidir(6, "propuesta");
  await q("#motivo-m7").fill("A12 por referencia y C09 por aviso.");
  await pulsar("revisar-m7");
  assert.match(await q("#respuesta-m7").innerText(), /prevalece/);
  await decidir(6, "actual");
  await pulsar("revisar-m7");
  assert.equal(await q("#publicar-m7").isEnabled(), true);
  assert.equal(await q("#salida-m7").getByText("2/2 · 100 %").count(), 2);
  await captura("m7");
  await page.reload();
  await q("#m7").waitFor();
  assert.equal(await q("#publicar-m7").isEnabled(), false);
  assert.match(await q("#respuesta-m7").innerText(), /recuperado/);
  await pulsar("revisar-m7");
  assert.equal(await q("#publicar-m7").isEnabled(), true);
  await pulsar("aviso-m7");
  assert.equal(await q("#publicar-m7").isEnabled(), false);
  assert.match(await q("#detalle-m7").innerText(), /D02/);
  await q("#caso-m7").selectOption("libre");
  assert.equal(await page.getByLabel("Decisión para el id 6").isEnabled(), false);
  await q("#caso-m7").selectOption("igual");
  assert.equal(await q("#tabla-m7 td.discrepancia").count(), 0);
  await pulsar("reiniciar-m7");
  await decidir(1, "propuesta");
  await decidir(6, "actual");
  await pulsar("revisar-m7");
  assert.equal(await q("#publicar-m7").isEnabled(), false);
  await q("#motivo-m7").fill("Acepto A12 y el aviso verificado C09.");
  await pulsar("revisar-m7");
  await pulsar("publicar-m7");
  const salida = q("#salida-m7 .puertas-barra").last();
  assert.match(await salida.textContent(), /A12C09/);
  await q("#lectura-m7").selectOption("Informe anterior");
  assert.match(await salida.textContent(), /0\/2/);
  await pulsar("exportar-m7");
  assert.match(await salida.textContent(), /A12C09/);
  await q("#lectura-m7").selectOption("Informe anterior");
  assert.match(await salida.textContent(), /0\/2/);
  await pulsar("reiniciar-m7");
  assert.match(await salida.textContent(), /1\/2/);
  assert.deepEqual(errores, []);
  await page.close();
  console.log("F7 y M7 correctas a", width, "px");
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    for (const width of [1366, 390, 320, 768]) await probar(browser, width);
  } finally {
    await browser.close();
  }
})();
