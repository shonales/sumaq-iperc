import { createClient } from "@supabase/supabase-js";
import { url, publishable } from "./config";
import {
  type Item,
  type Person,
  today,
  empty,
  type State,
  transition,
  type Entry,
} from "./model";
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
export const members: Person[] = [
  {
    id: "a",
    username: "lucia",
    name: "Lucía Flores",
    role: "admin",
    active: true,
  },
  {
    id: "s",
    username: "diego",
    name: "Diego Ramos",
    role: "supervisor",
    active: true,
  },
  {
    id: "w",
    username: "elena",
    name: "Elena Torres",
    role: "worker",
    active: true,
  },
];
export const samples = [
  [
    "Laboratorio de química",
    "Preparación de soluciones",
    "Químico",
    "Vapores irritantes",
    "Inhalación accidental",
    "Irritación respiratoria",
    "Verificar la extracción localizada y documentar el control de exposición.",
    "Ingeniería",
    "Jefatura de laboratorio",
    "Laboratorista",
  ],
  [
    "Biblioteca central",
    "Traslado de libros",
    "Ergonómico",
    "Carga manual de libros",
    "Sobreesfuerzo al transportar cajas",
    "Dolor lumbar",
    "Proveer carros de traslado y revisar la distribución de cargas.",
    "Ingeniería",
    "Coordinación de biblioteca",
    "Auxiliar",
  ],
  [
    "Pabellón académico",
    "Tránsito por escaleras",
    "Locativo",
    "Peldaños desgastados",
    "Caída a distinto nivel",
    "Fracturas",
    "Reparar peldaños y verificar las superficies de tránsito.",
    "Eliminación",
    "Servicios generales",
    "Docente",
  ],
  [
    "Oficinas administrativas",
    "Registro de expedientes",
    "Ergonómico",
    "Postura estática prolongada",
    "Sobrecarga postural",
    "Molestia cervical",
    "Ajustar la estación de trabajo y programar pausas.",
    "Administrativo",
    "Recursos humanos",
    "Asistente",
  ],
  [
    "Taller de mantenimiento",
    "Inspección de equipos",
    "Eléctrico",
    "Aislamiento deteriorado",
    "Contacto eléctrico",
    "Quemaduras",
    "Retirar de servicio el equipo y solicitar evaluación a personal autorizado.",
    "Eliminación",
    "Mantenimiento",
    "Técnico",
  ],
  [
    "Comedor universitario",
    "Limpieza de pasillos",
    "Locativo",
    "Piso húmedo",
    "Resbalón y caída",
    "Contusiones",
    "Reorganizar recorridos y delimitar el área de limpieza.",
    "Administrativo",
    "Jefatura de comedor",
    "Operario",
  ],
  [
    "Laboratorio de cómputo",
    "Conexión de equipos",
    "Locativo",
    "Cables en zona de paso",
    "Tropiezo",
    "Golpes",
    "Instalar canaletas fuera de la ruta de tránsito.",
    "Ingeniería",
    "Soporte técnico",
    "Técnico de soporte",
  ],
  [
    "Áreas verdes",
    "Cuidado de jardines",
    "Físico",
    "Radiación solar",
    "Exposición a radiación UV",
    "Lesión en la piel",
    "Reprogramar tareas y disponer de zonas de sombra.",
    "Administrativo",
    "Servicios generales",
    "Jardinero",
  ],
  [
    "Laboratorio de química",
    "Traslado de envases",
    "Locativo",
    "Obstáculos en el recorrido",
    "Caída al mismo nivel",
    "Contusión",
    "Despejar la ruta y verificar antes de cada traslado.",
    "Eliminación",
    "Jefatura de laboratorio",
    "Laboratorista",
  ],
  [
    "Biblioteca central",
    "Organización de estantes",
    "Mecánico",
    "Estantería inestable",
    "Caída de objetos",
    "Golpes",
    "Solicitar anclaje técnico y comprobar estabilidad.",
    "Ingeniería",
    "Infraestructura",
    "Auxiliar",
  ],
  [
    "Pabellón académico",
    "Dictado de clases",
    "Físico",
    "Ruido externo",
    "Exposición al ruido",
    "Fatiga",
    "Reubicar las clases durante las obras.",
    "Administrativo",
    "Escuela profesional",
    "Docente",
  ],
  [
    "Oficinas administrativas",
    "Atención en ventanilla",
    "Psicosocial",
    "Alta demanda simultánea",
    "Sobrecarga mental",
    "Estrés laboral",
    "Organizar turnos con apoyo durante horas punta.",
    "Administrativo",
    "Administración",
    "Asistente",
  ],
];
export function template(i: number): Entry {
  const [
    area,
    activity,
    type,
    hazard,
    risk,
    harm,
    measure,
    h,
    responsible,
    position,
  ] = samples[i];
  const [p, s] = [
    [4, 5],
    [3, 3],
    [3, 4],
    [2, 2],
    [3, 5],
    [3, 2],
    [2, 2],
    [3, 4],
    [2, 3],
    [2, 5],
    [2, 2],
    [3, 3],
  ][i];
  return {
    ...empty(),
    area,
    activity,
    type,
    hazard,
    risk,
    harm,
    measure,
    hierarchy: [h],
    responsible,
    position,
    process: [
      "Gestión académica",
      "Servicios universitarios",
      "Gestión académica",
      "Gestión documental",
      "Mantenimiento",
      "Servicios universitarios",
      "Soporte informático",
      "Mantenimiento",
      "Gestión académica",
      "Servicios universitarios",
      "Gestión académica",
      "Atención al público",
    ][i],
    consultation:
      "Ejemplo de consulta al personal del área durante un recorrido simulado.",
    existing: "Inducción general y señalización del área.",
    due: today([0, 5, -2, 7, 0, 6, 9, -1, 3, 8, 4, 9][i]),
    initial: [p, s],
    residual: [1, s],
  };
}
export function seed(): Item[] {
  const statuses: State[] = [
    "review",
    "active",
    "active",
    "closed",
    "active",
    "returned",
    "closed",
    "active",
    "review",
    "active",
    "closed",
    "review",
  ];
  return statuses.map((status, i) => {
    const author = i % 3 === 2 ? members[1] : members[2];
    const d = template(i);
    const item: Item = {
      id: "demo" + i,
      code: 12 - i,
      ...transition(author, null, "save", d),
    };
    if (status === "returned")
      Object.assign(
        item,
        transition(
          members[0],
          item,
          "return",
          undefined,
          "Precisar cómo se verificará la ruta alternativa.",
        ),
      );
    if (status === "active" || status === "closed")
      Object.assign(item, transition(members[0], item, "approve"));
    if (status === "closed")
      Object.assign(
        item,
        transition(
          members[1],
          item,
          "close",
          undefined,
          "Recorrido simulado y verificación de la medida registrada.",
        ),
      );
    item.history.forEach(
      (e, j) =>
        (e.at = new Date(
          Date.now() - (i * 24 + item.history.length - j) * 3600000,
        ).toISOString()),
    );
    item.updated = item.history.at(-1)!.at;
    return item;
  });
}
export const storageKey = "sumaq-demo-v1";
export function localItems() {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? "null") ?? seed();
  } catch {
    return seed();
  }
}
export function storageSave(items: Item[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    throw Error(
      "No hay espacio para guardar. Revisa el almacenamiento del dispositivo.",
    );
  }
}
