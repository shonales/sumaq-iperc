import { test } from "node:test";
import assert from "node:assert/strict";
import { score, validate, transition, grids } from "../src/model";
import { seed, members, template } from "../src/data";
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
test("Permisos y evidencia de cierre", () => {
  const list = seed(),
    s = members[1],
    w = members[2];
  assert.throws(() => transition(w, list[0], "approve"));
  assert.throws(() => transition(s, list[1], "close", undefined, ""));
  const r = list[1];
  r.data.residual = [5, 5];
  assert.throws(() =>
    transition(s, r, "close", undefined, "Cierre sin reducción"),
  );
  const item = transition(
    s,
    list[2],
    "close",
    undefined,
    "Recorrido registrado",
  );
  assert.equal(item.status, "closed");
  assert.equal(item.revision, list[2].revision + 1);
});
