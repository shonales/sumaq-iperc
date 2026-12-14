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
  page.setDefaultTimeout(30000);
  const btn = (name) => page.getByRole("button", { name, exact: true }).click();
  async function shot(file) {
    await page.evaluate(() => document.fonts.ready);
    if (file === "detail" || file === "form") {
      await page
        .locator("dialog")
        .screenshot({ path: "local/" + file + ".png" });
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
  const field = (name) => page.getByLabel(name, { exact: true });
  const shotPart = async (file, selector = "dialog") =>
    page.locator(selector).screenshot({ path: "local/" + file + ".png" });
  await shot("access");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("accessMobile");
  assert.equal(await page.locator("aside").count(), 0);
  await page.setViewportSize({ width: 1440, height: 1000 });
  if (
    !process.env.TARGET &&
    existsSync("../Acceso-Sumaq.txt") &&
    process.env.CAPTURE === "1"
  ) {
    await field("Usuario").fill("admin");
    await page
      .locator('[name="password"]')
      .fill(
        readFileSync("../Acceso-Sumaq.txt", "utf8").match(/inicial: (.+)/)[1],
      );
    await btn("Ingresar");
    await page.locator("aside, [role=alert]").first().waitFor();
    if(await page.getByRole("alert").count()) throw Error(await page.getByRole("alert").innerText());
    await page.locator("aside").waitFor();
    await shot("panel");
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("mobile");
    await page.setViewportSize({ width: 1400, height: 1100 });
    await btn("Ver matriz");
    assert.ok((await page.locator("tbody tr").count()) >= 12);
    await field("Matriz por área").selectOption("Biblioteca Central");
    await shotPart("table", "div.content");
    await page
      .locator("tbody tr")
      .filter({ hasText: "Devolución de libros" })
      .first()
      .click();
    await shotPart("record");
    await btn("Editar");
    await page
      .getByLabel(/Consulta y condiciones/)
      .fill(
        "El equipo solicita fraccionar los lotes y revisar las rutas de traslado.",
      );
    await page.getByLabel(/Consulta y condiciones/).blur();
    await shotPart("step1");
    await btn("Continuar");
    await page
      .getByLabel("Controles existentes")
      .fill(
        "Se revisa la ruta antes del traslado. Se distribuyen los libros por sección.",
      );
    await shotPart("step2");
    await btn("Continuar");
    await field("Fecha límite").fill("2026-12-21");
    await field("Fecha límite").blur();
    await shotPart("step3");
    await btn("Continuar");
    await shotPart("step4");
    await btn("Cerrar");
    await btn("Descartar");
    for (const [label, file] of [
      ["Libro Excel (.xlsx)", "v2.xlsx"],
      ["Informe PDF", "v2.pdf"],
    ]) {
      await btn("Exportar");
      await shotPart("exportar");
      const p = page.waitForEvent("download");
      await btn(label);
      await (await p).saveAs("local/" + file);
    }
    await btn("Equipo");
    await btn("Nueva cuenta");
    await field("Rol").selectOption("supervisor");
    await page.locator("input[name=area]").fill("Biblioteca Central");
    const username = page.locator("input[name=username]");
    await username.fill("enlace-01");
    assert.equal(await username.evaluate((el) => el.checkValidity()), true);
    await username.fill("ACCESO INVALIDO");
    assert.equal(await username.evaluate((el) => el.checkValidity()), false);
    await username.fill("");
    await shotPart("adminform");
    await btn("Cerrar");
    await page.locator(".profile").click();
    await shotPart("myaccount");
    await btn("Cerrar");
    await btn("Cerrar sesión");
  }
  await page.getByRole("button", { name: "Ingresar" }).waitFor();
  const file = page.waitForEvent("download");
  await btn("Manual de uso");
  await (await file).saveAs("local/manual.pdf");
  assert.deepEqual(
    readFileSync("local/manual.pdf"),
    readFileSync("public/Manual-Sumaq-IPERC.pdf"),
  );
  assert.deepEqual(errors, []);
  console.log(
    "OK · Acceso, adaptación móvil, manual" +
      (process.env.CAPTURE ? " y flujo autenticado, sin guardar cambios" : ""),
  );
} finally {
  await browser.close();
  server?.httpServer.close();
}
