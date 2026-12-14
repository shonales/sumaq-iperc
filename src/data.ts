import { createClient } from "@supabase/supabase-js";
import { url, publishable } from "./config";
import type { Item, Person } from "./model";
export const db = createClient(url, publishable, {
  auth: { persistSession: false, detectSessionInUrl: false },
});
export const account = (s: string) => s.trim().toLowerCase() + "@sumaq.invalid";
export async function command(body: Record<string, unknown>) {
  const { data, error } = await db.functions.invoke("equipo", { body });
  if (error) {
    const r = await error.context?.json?.().catch(() => null);
    throw Error(
      r?.error ??
        "No se pudo guardar. Comprueba la conexión o vuelve a iniciar sesión.",
    );
  }
  return data;
}
export async function loadTeam() {
  const {
    data: { session },
  } = await db.auth.getSession();
  if (!session) throw Error("Vuelve a iniciar sesión.");
  const people = await db.from("people").select("*").order("name");
  if (people.error)
    throw Error("No se pudo consultar el equipo. Comprueba tu conexión.");
  const user = people.data.find((p) => p.id === session.user.id);
  if (!user?.active)
    throw Error("Cuenta sin acceso. Consulta con administración.");
  const items: Item[] = [];
  if (user.must_change)
    return { user: user as Person, people: [] as Person[], items };
  for (let i = 0; ; i += 250) {
    const result = await db
      .from("assessments")
      .select("*")
      .order("updated", { ascending: false })
      .order("id")
      .range(i, i + 249);
    if (result.error)
      throw Error("No se pudo obtener la matriz. Comprueba tu conexión.");
    items.push(...(result.data as Item[]));
    if (result.data.length < 250) break;
  }
  return { user: user as Person, people: people.data as Person[], items };
}
