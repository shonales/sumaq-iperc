import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { transition } from "../_shared/model.ts";
const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  {
    auth: { persistSession: false, autoRefreshToken: false },
  },
);
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const respond = (body: unknown, status = 200) =>
  Response.json(body, { headers, status });
const fail = (error: string, status = 400) => respond({ error }, status);
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return fail("Usa POST.", 405);
  try {
    const jwt = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
    if (!jwt) return fail("Inicia sesión.", 401);
    const {
      data: { user },
    } = await db.auth.getUser(jwt);
    if (!user) return fail("Vuelve a iniciar sesión.", 401);
    const { data: actor } = await db
      .from("people")
      .select("*")
      .eq("id", user.id)
      .eq("active", true)
      .single();
    if (!actor) return fail("Cuenta sin acceso.", 403);
    const raw = await req.text();
    if (raw.length > 16000) return fail("Solicitud muy grande.");
    const body = JSON.parse(raw);
    const { action, id } = body;
    if (["create", "access", "password"].includes(action)) {
      if (actor.role !== "admin")
        return fail("Se requiere administración.", 403);
      const { username, name, role, password, active } = body;
      if (action !== "password" && !["supervisor", "worker"].includes(role))
        return fail("Rol no permitido.");
      if (
        action !== "access" &&
        (typeof password !== "string" ||
          password.length < 12 ||
          password.length > 64)
      )
        return fail("Usa de 12 a 64 caracteres.");
      if (action === "create") {
        if (
          typeof username !== "string" ||
          !/^[a-z0-9._-]{3,30}$/.test(username) ||
          typeof name !== "string" ||
          name.trim().length < 2 ||
          name.length > 80
        )
          return fail("Nombre o usuario incorrecto.");
        const { data, error } = await db.auth.admin.createUser({
          email: username + "@sumaq.invalid",
          password,
          email_confirm: true,
        });
        if (error || !data.user)
          return fail(
            "No se pudo crear la cuenta. Revisa si el usuario ya existe o cambia la contraseña.",
          );
        const insert = await db
          .from("people")
          .insert({ id: data.user.id, username, name: name.trim(), role });
        if (insert.error) {
          await db.auth.admin.deleteUser(data.user.id);
          return fail("No se pudo guardar el perfil.");
        }
      } else {
        const profile = await db
          .from("people")
          .select("role")
          .eq("id", id)
          .single();
        if (!profile.data || profile.data.role === "admin")
          return fail("Cuenta protegida.", 403);
        if (action === "access") {
          if (typeof active !== "boolean") return fail("Estado no válido.");
          const r = await db
            .from("people")
            .update({ active, role })
            .eq("id", id)
            .neq("role", "admin");
          if (r.error) return fail("No se pudo cambiar el acceso.");
        } else {
          const r = await db.auth.admin.updateUserById(id, { password });
          if (r.error) return fail("No se pudo cambiar la clave.");
        }
      }
      return respond({ ok: true });
    }
    let old = null;
    if (id) {
      const r = await db.from("assessments").select("*").eq("id", id).single();
      old = r.data;
      if (!old || (actor.role === "worker" && old.author !== actor.id))
        return fail("Registro no disponible.", 403);
      if (body.revision !== old.revision)
        return fail(
          "Otra persona cambió la evaluación. Actualiza la matriz y vuelve a abrirla.",
          409,
        );
    }
    let next;
    try {
      next = transition(actor, old, action, body.data, body.comment);
    } catch (e) {
      return fail((e as Error).message);
    }
    const t = db.from("assessments");
    const query = old
      ? t.update(next).eq("id", id).eq("revision", old.revision)
      : t.insert(next);
    const { data, error } = await query.select("id").single();
    if (error)
      return fail(
        "No se guardó. Actualiza la matriz y revisa la versión.",
        409,
      );
    return respond(data);
  } catch {
    return fail("Error al procesar la solicitud.");
  }
});
