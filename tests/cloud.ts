import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { url, publishable } from "../src/config";
import { account } from "../src/data";
import assert from "node:assert/strict";
import { catalog } from "../scripts/areas";
const area = "Biblioteca Central";
const template = (i: number) => ({
  ...catalog[8 + (i % 2)].data,
  due: "2026-12-30",
  consultation: "Verificación interna",
  existing: "Inducción de personal",
});
const admin = createClient(url, process.env.SUMAQ_SERVER_KEY!);
const client = () =>
  createClient(url, publishable, { auth: { persistSession: false } });
const root = client(),
  worker = client(),
  supervisor = client(),
  stranger = client(),
  reader = client();
const password = randomBytes(18).toString("base64url") + "A8!";
const users: string[] = [];
const records: string[] = [];
async function signIn(c: typeof worker, name: string, pw = password) {
  const { error } = await c.auth.signInWithPassword({
    email: account(name),
    password: pw,
  });
  if (error) throw Error(error.message);
}
async function send(c: typeof worker, body: any, success = true) {
  const { error, data } = await c.functions.invoke("equipo", { body });
  if (error && success)
    throw Error((await error.context?.text()) ?? error.message);
  assert.equal(!error, success);
  return data;
}
try {
  await signIn(
    root,
    "admin",
    readFileSync("../Acceso-Sumaq.txt", "utf8").match(/inicial: (.+)/)![1],
  );
  for (const [role, c] of [
    ["worker", worker],
    ["supervisor", supervisor],
    ["supervisor", stranger],
    ["reader", reader],
  ] as const) {
    const username = "prueba" + randomBytes(5).toString("hex");
    await send(root, {
      action: "create",
      name: "Prueba " + username,
      role,
      area: c === stranger ? "Comedor universitario" : area,
      username,
      password,
    });
    const { data } = await admin
      .from("people")
      .select("id")
      .eq("username", username)
      .single();
    users.push(data!.id);
    await signIn(c, username);
    assert.equal((await c.from("assessments").select("id")).data?.length, 0);
    await send(c, { action: "save", data: template(0) }, false);
    const pw = randomBytes(18).toString("base64url") + "Z2!";
    await send(c, { action: "change_own", password: pw });
    await signIn(c, username, pw);
    const { data: views } = await c.from("assessments").select("*");
    assert.ok(
      views?.length &&
        views.every(
          (v) =>
            v.data.area === (c === stranger ? "Comedor universitario" : area),
        ),
    );
  }
  console.log("OK · Alta y sesión de los cuatro roles y rotación obligatoria");
  const { id } = await send(worker, { action: "save", data: template(0) });
  records.push(id);
  await send(reader, { action: "save", data: template(0) }, false);
  await send(reader, { action: "approve", id, revision: 1 }, false);
  await send(
    worker,
    { action: "save", data: { ...template(1), area: "Comedor universitario" } },
    false,
  );

  assert.equal(
    (await stranger.from("assessments").select("id").eq("id", id)).data?.length,
    0,
  );
  assert.equal(
    (await supervisor.from("assessments").select("id").eq("id", id)).data
      ?.length,
    1,
  );
  assert.ok(
    (await worker.from("assessments").update({ status: "closed" }).eq("id", id))
      .error,
  );
  assert.ok(
    (await worker.from("people").update({ role: "admin" }).eq("id", users[0]))
      .error,
  );
  await send(
    stranger,
    { id, action: "save", revision: 1, data: template(1) },
    false,
  );
  await send(worker, { id, action: "approve", revision: 1 }, false);
  await send(
    supervisor,
    { action: "access", id: users[0], active: false, role: "worker" },
    false,
  );
  console.log(
    "OK · Permisos, lectura entre dispositivos y bloqueo de escritura directa",
  );
  await send(supervisor, {
    action: "return",
    id,
    revision: 1,
    comment: "Completar controles",
  });
  await send(worker, { action: "save", id, revision: 2, data: template(1) });
  await send(root, { action: "approve", id, revision: 2 }, false);
  await send(supervisor, { action: "approve", id, revision: 3 });
  await send(root, {
    action: "close",
    id,
    revision: 4,
    comment: "Inspección de prueba",
  });
  const r = await worker
    .from("assessments")
    .select("status,history")
    .eq("id", id)
    .single();
  assert.equal(r.data?.status, "closed");
  assert.equal(r.data?.history.length, 5);
  await send(root, {
    action: "access",
    id: users[0],
    role: "worker",
    area,
    active: false,
  });
  assert.equal(
    (await worker.from("assessments").select().eq("id", id)).data?.length,
    0,
  );
  await send(worker, { action: "save", data: template(2) }, false);
  console.log("OK · Corrección, versiones, aprobación, cierre y suspensión");
} finally {
  for (const id of records) {
    const { error } = await admin.from("assessments").delete().eq("id", id);
    assert.ifError(error);
  }
  for (const id of users) {
    const { error } = await admin.auth.admin.deleteUser(id);
    assert.ifError(error);
  }
  await root.auth.signOut({ scope: "local" });
  console.log("Datos temporales retirados.");
}
