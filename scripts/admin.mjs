// Alta inicial. Mantener las claves de servidor exclusivamente en memoria.
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { writeFileSync, existsSync } from "node:fs";
const file = "../Acceso-Sumaq.txt";
if (existsSync(file)) throw Error("Ya existe un archivo de acceso.");
const db = createClient(
  "https://ifchtakomegdcbagjexp.supabase.co",
  process.env.SUMAQ_SERVER_KEY,
);
const password = randomBytes(18).toString("base64url") + "a8!";
const username = "admin";
const email = username + "@sumaq.invalid";
const { data, error } = await db.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});
if (error) throw Error(error.message);
const { error: profileError } = await db
  .from("people")
  .insert({
    id: data.user.id,
    name: "Administración SIG",
    role: "admin",
    username,
  });
if (profileError) {
  await db.auth.admin.deleteUser(data.user.id);
  throw Error(profileError.message);
}
writeFileSync(
  file,
  [
    "Sumaq IPERC · Acceso privado de administración",
    "https://shonales.github.io/sumaq-iperc/",
    "Entra en Iniciar sesión.",
    "Usuario: " + username,
    "Clave inicial: " + password,
    "Cámbiala desde Mi cuenta. No compartas este archivo. Elimina esta copia cuando hayas guardado la nueva contraseña.",
  ].join("\r\n"),
  { flag: "wx", mode: 0o600 },
);
console.log("Perfil inicial listo.");
