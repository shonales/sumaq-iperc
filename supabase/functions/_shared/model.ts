export const methods = {
  sig: "Curso · 5×5",
  unaj: "UNAJ · Índices",
  ae: "Curso · A–E",
};
export type Method = keyof typeof methods;
export const roles = {
  admin: "Administrador",
  supervisor: "Supervisor SST",
  worker: "Trabajador",
  reader: "Consulta",
};
export type Role = keyof typeof roles;
export type Person = {
  id: string;
  name: string;
  username: string;
  role: Role;
  active: boolean;
  area: string | null;
  must_change: boolean;
};
export const states = {
  review: "En revisión",
  returned: "Observada",
  active: "En ejecución",
  closed: "Verificada",
};
export type State = keyof typeof states;
export type Action = "save" | "return" | "approve" | "close" | "reopen";
export const controls = [
  "Eliminación",
  "Sustitución",
  "Ingeniería",
  "Administrativo",
  "EPP",
];
export const types = [
  "Locativo",
  "Físico",
  "Químico",
  "Biológico",
  "Mecánico",
  "Eléctrico",
  "Ergonómico",
  "Psicosocial",
  "Natural",
  "Otro",
];
export const situations = ["Rutinaria", "No rutinaria", "Emergencia"];
export const grids = [
  [1, 2, 4, 7, 11],
  [3, 5, 8, 12, 16],
  [6, 9, 13, 17, 20],
  [10, 14, 18, 21, 23],
  [15, 19, 22, 24, 25],
];
export const levels = {
  sig: ["Bajo", "Moderado", "Alto", "Crítico"],
  ae: ["Bajo", "Medio", "Alto"],
  unaj: ["Trivial", "Tolerable", "Moderado", "Importante", "Intolerable"],
};
export const tones: Record<string, string> = {
  Bajo: "green",
  Trivial: "mint",
  Tolerable: "green",
  Medio: "gold",
  Moderado: "gold",
  Alto: "orange",
  Importante: "orange",
  Crítico: "red",
  Intolerable: "red",
};
export const hints: Record<Method, string> = {
  sig: "P × S · Bajo 1–4, moderado 5–9, alto 10–14 y crítico desde 15. Los tres primeros intervalos son una propuesta didáctica.",
  ae: "Tabla de la pág. 14 · Alto 1–8, medio 9–15 y bajo 16–25. El valor 1 es el de mayor riesgo.",
  unaj: "(A + B + C + D) × IS · Trivial 4, tolerable 5–8, moderado 9–16, importante 17–24 e intolerable 25–36.",
};
export const factors: Record<Method, string[][]> = {
  sig: [
    [
      "Probabilidad",
      "Muy rara",
      "Poco probable",
      "Posible",
      "Probable",
      "Muy frecuente",
    ],
    ["Severidad", "Menor", "Leve", "Seria", "Grave", "Catastrófica"],
  ],
  ae: [
    [
      "Probabilidad",
      "Común",
      "Ha sucedido",
      "Podría suceder",
      "Raro",
      "Prácticamente imposible",
    ],
    ["Severidad", "Catastrófica", "Mortal", "Permanente", "Temporal", "Menor"],
  ],
  unaj: [
    ["A · Personas expuestas", "1 a 3", "4 a 12", "Más de 12"],
    [
      "B · Procedimientos",
      "Suficientes",
      "Parciales o deficientes",
      "Inexistentes",
    ],
    [
      "C · Capacitación",
      "Personal entrenado",
      "Entrenamiento parcial",
      "Sin entrenamiento",
    ],
    [
      "D · Exposición",
      "Anual o esporádica",
      "Mensual o eventual",
      "Diaria o permanente",
    ],
    [
      "IS · Severidad",
      "Sin incapacidad o malestar",
      "Incapacidad temporal o daño reversible",
      "Incapacidad permanente o daño irreversible",
    ],
  ],
};
export function score(m: Method, a: number[]) {
  const [p, s, c, d, is] = a;
  const n =
    m === "unaj"
      ? (p + s + c + d) * is
      : m === "ae"
        ? grids[s - 1][p - 1]
        : p * s;
  const rank =
    m === "unaj"
      ? n <= 4
        ? 0
        : n <= 8
          ? 1
          : n <= 16
            ? 2
            : n <= 24
              ? 3
              : 4
      : m === "ae"
        ? n <= 8
          ? 2
          : n <= 15
            ? 1
            : 0
        : n < 5
          ? 0
          : n < 10
            ? 1
            : n < 15
              ? 2
              : 3;
  const level = levels[m][rank];
  const tone = m === "ae" && rank === 2 ? "red" : tones[level];
  const formula =
    m === "unaj"
      ? "(" + [p, s, c, d].join(" + ") + ") × " + is
      : m === "ae"
        ? "ABCDE"[p - 1] + " / " + s
        : p + " × " + s;
  return {
    n,
    level,
    tone,
    formula,
    priority: tone === "red" || tone === "orange",
    urgent: tone === "red",
  };
}
export type Entry = {
  area: string;
  process: string;
  position: string;
  activity: string;
  situation: string;
  type: string;
  hazard: string;
  risk: string;
  harm: string;
  consultation: string;
  existing: string;
  method: Method;
  initial: number[];
  residual: number[];
  hierarchy: string[];
  measure: string;
  responsible: string;
  due: string;
};
export type EventLog = {
  by: string;
  at: string;
  comment: string;
  action: string;
  previous?: Entry;
};
export type Item = {
  reference?: string | null;
  id: string;
  code: number;
  author: string;
  status: State;
  data: Entry;
  history: EventLog[];
  revision: number;
  updated: string;
};
export function today(change = 0) {
  return new Date(Date.now() - 5 * 3600000 + 86400000 * change)
    .toISOString()
    .slice(0, 10);
}
export function empty(): Entry {
  return {
    area: "",
    process: "",
    position: "",
    activity: "",
    situation: situations[0],
    type: "",
    hazard: "",
    risk: "",
    harm: "",
    consultation: "",
    existing: "",
    method: "sig",
    initial: [3, 3],
    residual: [3, 3],
    hierarchy: [],
    measure: "",
    responsible: "",
    due: "",
  };
}
export function validate(v: Entry) {
  if (!v || typeof v !== "object" || !Object.hasOwn(methods, v.method))
    throw Error("Método no válido.");
  const fields = Object.keys(empty()) as (keyof Entry)[];
  for (const key of fields) {
    const x = v[key];
    if (["initial", "residual", "hierarchy"].includes(key)) continue;
    if (typeof x !== "string" || !x.trim() || x.length > 500)
      throw Error("Completa todos los campos con un máximo de 500 caracteres.");
  }
  if (v.area.trim().length < 2 || v.area.trim().length > 110)
    throw Error("El área requiere de 2 a 110 caracteres.");
  if (!types.includes(v.type) || !situations.includes(v.situation))
    throw Error("Revisa el tipo de peligro y la tarea.");
  for (const a of [v.initial, v.residual]) {
    const f = factors[v.method];
    if (
      !Array.isArray(a) ||
      a.length !== f.length ||
      !f.every(
        (opts, i) => Number.isInteger(a[i]) && a[i] > 0 && a[i] < opts.length,
      )
    )
      throw Error("Revisa las puntuaciones.");
  }
  if (
    !Array.isArray(v.hierarchy) ||
    !v.hierarchy.length ||
    v.hierarchy.length > 5 ||
    !v.hierarchy.every((h) => controls.includes(h))
  )
    throw Error("Selecciona al menos un tipo de control.");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(v.due) ||
    isNaN(Date.parse(v.due)) ||
    new Date(v.due).toISOString().slice(0, 10) !== v.due
  )
    throw Error("Fecha no válida.");
  return Object.fromEntries(
    fields.map((k) => [k, typeof v[k] === "string" ? v[k].trim() : v[k]]),
  ) as Entry;
}
export function inArea(u: Person, area: string) {
  return (
    u.active &&
    !u.must_change &&
    (u.role === "admin" || (!!u.area && u.area === area))
  );
}
export function canReview(u: Person) {
  return (
    u.active &&
    !u.must_change &&
    (u.role === "admin" || u.role === "supervisor")
  );
}
export function canEdit(u: Person, r: Item) {
  return (
    (r.status === "review" || r.status === "returned") &&
    inArea(u, r.data.area) &&
    (canReview(u) || (u.role === "worker" && u.id === r.author))
  );
}
export function transition(
  user: Person,
  old: Item | null,
  action: Action,
  entry?: Entry,
  comment = "",
) {
  if (!user.active) throw Error("Acceso suspendido.");
  if (user.must_change || user.role === "reader")
    throw Error("No tienes permiso para realizar esta acción.");
  if (old && !inArea(user, old.data.area))
    throw Error("Registro fuera de tu área.");
  if (typeof comment !== "string" || comment.length > 500)
    throw Error("La nota admite hasta 500 caracteres.");
  let status: State = "review",
    label = old ? "Evaluación actualizada" : "Evaluación registrada";
  const data = action === "save" && entry ? validate(entry) : old?.data;
  if (!data) throw Error("Faltan los datos de evaluación.");
  if (action === "save") {
    if (!inArea(user, data.area) || (old && old.data.area !== data.area))
      throw Error("No se permite registrar o mover esta ficha a otra área.");
    if (!entry || (old && !canEdit(user, old)))
      throw Error("No puedes editar esta evaluación.");
  } else {
    if (!old || !canReview(user)) throw Error("Se requiere un supervisor.");
    if (action === "approve" && old.status === "review") {
      if (!data.consultation || !data.existing || !data.due)
        throw Error(
          "Edita la ficha y completa la consulta, los controles actuales y el plazo.",
        );
      validate(data);
      status = "active";
      label = "Plan aprobado";
    } else if (
      action === "return" &&
      ["review", "active"].includes(old.status)
    ) {
      status = "returned";
      label = "Devuelta para corrección";
    } else if (action === "close" && old.status === "active") {
      if (score(data.method, data.residual).priority)
        throw Error(
          "Riesgo residual alto o superior. Devuelve para revisar los controles.",
        );
      status = "closed";
      label = "Control verificado";
    } else if (action === "reopen" && old.status === "closed") {
      status = "returned";
      label = "Evaluación reabierta";
    } else throw Error("Cambio de estado no permitido.");
    if (action !== "approve" && comment.trim().length < 5)
      throw Error("Describe el motivo o la evidencia (mínimo 5 caracteres).");
  }
  const updated = new Date().toISOString();
  const event: EventLog = {
    at: updated,
    by: user.name,
    comment: comment.trim(),
    action: label,
  };
  if (action === "save" && old) event.previous = old.data;
  return {
    author: old?.author ?? user.id,
    status,
    data,
    history: [...(old?.history ?? []), event],
    revision: (old?.revision ?? 0) + 1,
    updated,
  };
}
