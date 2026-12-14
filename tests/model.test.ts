import { test } from "node:test";
import assert from "node:assert/strict";
import { score, validate, transition, grids } from "../src/model";
import { catalog } from "../scripts/areas";
import { canEdit } from "../src/model";
const template = (i: number) => ({
  ...catalog[i].data,
  due: "2027-01-18",
  consultation: "Aportes del equipo",
  existing: "Indicaciones de ingreso",
});
test("25 cruces en el método 5×5", () => {
  for (let p = 1; p <= 5; p++)
    for (let s = 1; s <= 5; s++) {
      const r = score("sig", [p, s]);
      assert.equal(r.n, p * s);
      assert.equal(r.urgent, p * s >= 15);
    }
  assert.equal(score("sig", [3, 4]).level, "Alto");
});
test("A–E mantiene la tabla de la página 14 y su dirección", () => {
  assert.deepEqual(
    grids.flat().sort((a, b) => a - b),
    Array.from({ length: 25 }, (_, i) => i + 1),
  );
  for (let p = 1; p <= 5; p++)
    for (let s = 1; s <= 5; s++)
      assert.equal(score("ae", [p, s]).n, grids[s - 1][p - 1]);
  assert.equal(score("ae", [1, 1]).level, "Alto");
  assert.equal(score("ae", [5, 5]).level, "Bajo");
  assert.equal(score("ae", [1, 5]).level, "Medio");
});
test("243 combinaciones de índices, incluido ejemplo del anexo 7", () => {
  for (let i = 0; i < 243; i++) {
    const a = i
      .toString(3)
      .padStart(5, "0")
      .split("")
      .map((x) => Number(x) + 1);
    const r = score("unaj", a);
    const n = a.slice(0, 4).reduce((s, x) => s + x, 0) * a[4];
    assert.equal(r.n, n);
    assert.equal(
      r.level,
      n === 4
        ? "Trivial"
        : n <= 8
          ? "Tolerable"
          : n <= 16
            ? "Moderado"
            : n <= 24
              ? "Importante"
              : "Intolerable",
    );
  }
  assert.equal(score("unaj", [1, 2, 2, 1, 1]).n, 6);
});
test("Rechaza factores fuera de escala, fechas y valores ausentes", () => {
  for (const bad of [
    { initial: [6, 1] },
    { method: "otro" },
    { residual: [0, 3] },
    { area: " " },
    { hierarchy: [] },
    { due: "2026-02-31" },
  ])
    assert.throws(() => validate({ ...template(1), ...bad } as any));
});

test("Separación de áreas, autores y rol de consulta", () => {
  const d = template(0);
  const u = {
    name: "Equipo",
    id: "a",
    username: "equipo",
    active: true,
    role: "worker",
    area: d.area,
    must_change: false,
  } as const;
  const s = { ...u, id: "b", role: "supervisor" } as const;
  const r = { id: "first", code: 1, ...transition(u, null, "save", d) };
  assert.ok(canEdit(u, r) && canEdit(s, r));
  for (const invalid of [
    { ...u, id: "b" },
    { ...s, role: "reader" as const },
    { ...s, area: "Otra" },
    { ...u, must_change: true },
    { ...s, active: false },
  ]) {
    assert.equal(canEdit(invalid, r), false);
    assert.throws(() => transition(invalid, r, "save", d));
  }
  assert.throws(() => transition(u, r, "approve"));
  assert.throws(() =>
    transition(s, { ...r, data: catalog[0].data }, "approve"),
  );
  const a = { ...r, ...transition(s, r, "approve") };
  assert.throws(() => transition(s, a, "close"));
  assert.throws(() =>
    transition(
      s,
      { ...a, data: { ...d, residual: [3, 3, 3, 3, 3] } },
      "close",
      undefined,
      "Inspección pendiente",
    ),
  );
  assert.equal(
    transition(s, a, "close", undefined, "Inspección completada").status,
    "closed",
  );
});
test("Los documentos no simulan inspecciones ni plazos", () => {
  assert.equal(catalog.length, 12);
  assert.equal(new Set(catalog.map((r) => r.data.area)).size, 6);
  for (const r of catalog)
    assert.ok(r.reference && !r.data.due && !r.data.consultation);
});
