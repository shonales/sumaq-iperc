import { chromium } from "playwright-core";
import { preview } from "vite";
const server = process.env.TARGET
  ? null
  : await preview({
      preview: { port: 4461, host: "127.0.0.1", strictPort: true },
    });
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
mkdirSync("local", { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error(msg.text());
  });
  page.setDefaultTimeout(12000);
  const btn = (name) => page.getByRole("button", { name, exact: true }).click();
  async function shot(file) {
    await page.evaluate(() => document.fonts.ready);
    if (file === "detail" || file === "form") {
      await page.locator("dialog").screenshot({ path: "local/" + file + ".png" });
      return;
    }
    await page.screenshot({ path: "local/" + file + ".png", fullPage: true });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      file,
    );
  }
  await page.goto(process.env.TARGET || "http://127.0.0.1:4461/", {
    waitUntil: "networkidle",
  });
  await shot("panel");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  await btn("Nueva evaluación");
  await page.getByLabel("Ejemplo", { exact: true }).selectOption("3");
  await btn("Continuar");
  await shot("mobile-form");
  await page.setViewportSize({ width: 1366, height: 940 });
  await shot("form");
  await btn("Continuar");
  await btn("Continuar");
  await btn("Enviar a revisión");
  await page.getByText("Evaluación enviada a revisión.").waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await btn("Ver matriz");
  await shot("matriz");
  assert.equal(await page.locator("tbody tr").count(), 13);
  await page.locator("tbody tr").first().click();
  await shot("detail");
  await btn("Aprobar plan");
  await btn("Plan de acción");
  await page.locator("tbody tr").filter({ hasText: "IP-013" }).click();
  await page
    .getByRole("textbox", { name: /Evidencia/ })
    .fill("Se comprobaron los peldaños durante la inspección simulada.");
  await btn("Verificar y cerrar");
  await page.locator("dialog").waitFor({ state: "detached" });
  await btn("Matriz IPERC");
  await page.getByLabel("Buscar").fill("IP-013");
  assert.equal(await page.locator("tbody tr").count(), 1);
  await page.getByText("Verificada", { exact: true }).last().waitFor();
  await btn("Limpiar");
  for (const [label, file] of [
    ["Libro Excel (.xlsx)", "matriz.xlsx"],
    ["Informe PDF", "matriz.pdf"],
  ]) {
    await btn("Exportar");
    const p = page.waitForEvent("download");
    await btn(label);
    await (await p).saveAs("local/" + file);
  }
  await btn("Equipo");
  await shot("team");
  await btn("Probar roles");
  await page.getByRole("button", { name: /Elena Torres/ }).click();
  assert.equal(
    await page.getByRole("button", { name: "Equipo", exact: true }).count(),
    0,
  );
  await btn("Iniciar sesión");
  await shot("login");
  await btn("Cerrar");
  await page.setViewportSize({ width: 360, height: 800 });
  await btn("Abrir menú");
  await btn("Matriz IPERC");
  await shot("mobile-matrix");
  if (existsSync("public/Manual-Sumaq-IPERC.pdf")) {
    await btn("Abrir menú");
    await btn("Ayuda y manuales");
    const file = page.waitForEvent("download");
    await btn("Manual de usuario y administración");
    await (await file).saveAs("local/manual.pdf");
    assert.deepEqual(readFileSync("local/manual.pdf"),readFileSync("public/Manual-Sumaq-IPERC.pdf"));
  }
  assert.deepEqual(errors, []);
  console.log(
    "OK · Escritorio, móvil, ejemplo, persistencia, aprobación, cierre, filtros, Excel, PDF y roles.",
  );
} finally {
  await browser.close();
  server?.httpServer.close();
}
