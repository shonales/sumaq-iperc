import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Table2,
  ListChecks,
  Users,
  BookOpen,
  Landmark,
  Bell,
  ChevronsUpDown,
  Menu,
  Plus,
  ClipboardList,
  TriangleAlert,
  Clock3,
  CircleCheckBig,
  ChevronRight,
  Search,
  Download,
  FileSpreadsheet,
  FileText,
  LogIn,
  CloudCheck,
  RefreshCw,
  Grid3X3,
  Smartphone,
  CalendarDays,
  Info,
  SlidersHorizontal,
} from "lucide-react";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "./style.css";
import {
  type Item,
  type Entry,
  type Method,
  type Person,
  type Action,
  methods,
  states,
  score,
  levels,
  tones,
  roles,
  today,
  transition,
  hints,
} from "./model";
import {
  command,
  db,
  members,
  localItems,
  storageSave,
  seed,
  loadTeam,
} from "./data";
import {
  Modal,
  AreaIcon,
  Badge,
  Status,
  Select,
  RiskGrid,
  code,
  dt,
} from "./ui";
import { Editor } from "./Form";
import { Detail } from "./Detail";
import { Team, Account } from "./Accounts";
const pages = [
  "Resumen",
  "Matriz IPERC",
  "Plan de acción",
  "Equipo",
  "Metodología",
  "Ayuda y manuales",
];
const icons = [LayoutDashboard, Table2, ListChecks, Users, Grid3X3, BookOpen];
const urgent = (r: Item) =>
  score(r.data.method, r.data.initial).priority && r.status !== "closed";
const late = (r: Item) => r.status !== "closed" && r.data.due < today();
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const colors: Record<string, string> = {
  green: "#1ab391",
  mint: "#76d7bd",
  orange: "#f28a48",
  red: "#e65461",
  gold: "#f5bf48",
};
const defaults = {
  q: "",
  method: "",
  status: "",
  area: "",
  level: "",
  mode: "",
};
function Chart({
  items,
  filter,
}: {
  items: Item[];
  filter: (x: Partial<typeof defaults>) => void;
}) {
  const [method, set] = useState<Method>(items[0]?.data.method ?? "sig");
  const data = items.filter((r) => r.data.method === method);
  let start = 0;
  const groups = levels[method].map((label) => {
    const count = data.filter(
      (r) => score(method, r.data.initial).level === label,
    ).length;
    const color =
      colors[method === "ae" && label === "Alto" ? "red" : tones[label]];
    const offset = start;
    start += (count / (data.length || 1)) * 100;
    return { label, count, color, offset, pct: start - offset };
  });
  return (
    <section className="panel chart">
      <div className="line">
        <h2>Nivel de riesgo</h2>
        <Select
          label="Método del gráfico"
          value={method}
          onChange={(v) => set(v as Method)}
          options={{ sig: "5×5", ae: "A–E", unaj: "Índices" }}
        />
      </div>
      <div className="donut">
        <svg viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r="50"
            fill="none"
            stroke="#edf3f4"
            strokeWidth="15"
          />
          {groups.map(
            (g) =>
              g.count > 0 && (
                <circle
                  key={g.label}
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  strokeWidth="15"
                  stroke={g.color}
                  pathLength="100"
                  strokeDasharray={
                    g.pct === 100
                      ? "100 0"
                      : g.pct - 0.65 + " " + (100 - g.pct + 0.65)
                  }
                  strokeDashoffset={-g.offset}
                />
              ),
          )}
        </svg>
        <div>
          <strong>{data.length}</strong>
          <small>Evaluaciones</small>
        </div>
      </div>
      <div className="legend">
        {groups.map((g) => (
          <button
            key={g.label}
            onClick={() => filter({ method, level: g.label })}
          >
            <i style={{ background: g.color }} />
            {g.label}
            <b>{g.count}</b>
            <small>{Math.round(g.pct)}%</small>
          </button>
        ))}
      </div>
    </section>
  );
}
function Dashboard({
  items,
  filter,
  open,
  add,
}: {
  items: Item[];
  filter: (x: Partial<typeof defaults>) => void;
  open: (r: Item) => void;
  add: () => void;
}) {
  const stats = [
    {
      title: "Evaluaciones",
      n: items.length,
      Icon: ClipboardList,
      c: "aqua",
      f: {},
    },
    {
      title: "Riesgos prioritarios",
      n: items.filter(urgent).length,
      Icon: TriangleAlert,
      c: "rose",
      f: { mode: "priority" },
    },
    {
      title: "En revisión",
      n: items.filter((r) => r.status === "review").length,
      Icon: Clock3,
      c: "amber",
      f: { status: "review" },
    },
    {
      title: "Controles verificados",
      n: items.filter((r) => r.status === "closed").length,
      Icon: CircleCheckBig,
      c: "sky",
      f: { status: "closed" },
    },
  ];
  return (
    <>
      <section className="hero">
        <div className="eyebrow">
          <CalendarDays size={15} />
          {new Intl.DateTimeFormat("es-PE", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "America/Lima",
          }).format(new Date())}
        </div>
        <h1>Panel de prevención</h1>
        <p>Seguridad y salud en el trabajo</p>
        <button onClick={add} className="primary">
          <Plus />
          Nueva evaluación
        </button>
      </section>
      <section className="stats">
        {stats.map((x) => (
          <button
            onClick={() => filter(x.f)}
            className="panel metric"
            key={x.title}
          >
            <span className={"statIcon " + x.c}>
              <x.Icon />
            </span>
            <span>
              <strong>{x.n}</strong>
              {x.title}
            </span>
          </button>
        ))}
      </section>
      <div className="dashboard">
        <section className="panel recent">
          <div className="line">
            <h2>Evaluaciones recientes</h2>
            <button className="text" onClick={() => filter({})}>
              Ver matriz
            </button>
          </div>
          <div className="recentHead">
            <span>Área y actividad</span>
            <span>Riesgo actual</span>
            <span>Estado</span>
          </div>
          {items.slice(0, 5).map((r) => (
            <button className="recentRow" key={r.id} onClick={() => open(r)}>
              <div className="row">
                <AreaIcon area={r.data.area} />
                <div className="truncate">
                  <b>{r.data.area}</b>
                  <small>{r.data.activity}</small>
                </div>
              </div>
              <Badge data={r.data} />
              <Status s={r.status} />
              <ChevronRight size={17} />
            </button>
          ))}
          {!items.length && (
            <div className="empty">
              <ClipboardList />
              <h3>Aún no hay evaluaciones</h3>
              <p>Registra un peligro para empezar tu matriz.</p>
              <button onClick={add}>Crear evaluación</button>
            </div>
          )}
        </section>
        <Chart items={items} filter={filter} />
      </div>
    </>
  );
}
function Guide() {
  const [m, set] = useState<Method>("sig"),
    [a, change] = useState([3, 5]);
  return (
    <>
      <div className="pageTitle">
        <h1>Metodología IPERC</h1>
        <p>Identificación de peligros, evaluación de riesgos y controles</p>
      </div>
      <section className="panel pad explain">
        <div>
          <h2>Explora las escalas</h2>
          <label>
            Método
            <Select
              label="Método"
              options={methods}
              value={m}
              onChange={(k) => {
                set(k as Method);
                change(k === "unaj" ? [1, 2, 2, 1, 1] : [3, 5]);
              }}
            />
          </label>
          <p>{hints[m]}</p>
          <p>
            {m === "unaj"
              ? "A mide personas expuestas, B procedimientos, C capacitación y D frecuencia de exposición. Cada índice va de 1 a 3, igual que la severidad. Ejemplo del anexo 7 de la UNAJ."
              : m === "ae"
                ? "A es común y E casi imposible. La severidad va de 1 (catastrófica) a 5 (menor). El número se consulta en la tabla."
                : "Multiplica la probabilidad y la severidad, ambas de 1 a 5. El curso indica acción inmediata cuando el resultado llega a 15."}
          </p>
          {m !== "unaj" && (
            <small>Pulsa una celda para comprobar su resultado.</small>
          )}
        </div>
        <RiskGrid m={m} a={a} change={change} />
      </section>
      <section className="panel pad">
        <h2>De la identificación a la verificación</h2>
        <dl>
          <div>
            <dt>Identifica</dt>
            <dd>
              Separa la fuente de daño (piso húmedo), el evento (resbalón) y su
              consecuencia (contusión). Consulta al personal del puesto.
            </dd>
          </div>
          <div>
            <dt>Evalúa</dt>
            <dd>
              Valora la situación actual. Registra el método y usa la misma
              escala para el residual. El gráfico separa los métodos.
            </dd>
          </div>
          <div>
            <dt>Controla</dt>
            <dd>
              Prioriza eliminación, sustitución, ingeniería, administración y
              finalmente equipos de protección personal. Define responsable y
              plazo.
            </dd>
          </div>
          <div>
            <dt>Verifica</dt>
            <dd>
              Confirma la eficacia con evidencia. Si cambia la situación, reabre
              y actualiza. Los prioritarios son casos abiertos altos o críticos,
              importantes o intolerables.
            </dd>
          </div>
        </dl>
        <p className="hint">
          Proyecto académico · Taller 03 de SIG, semana 11, págs. 11–14, 19–21 y
          25. Adaptación del formato SST-FT-003 de la UNAJ y rangos de la R. M.
          050-2013-TR. Requiere validación de SST antes de cualquier uso
          institucional.
        </p>
      </section>
    </>
  );
}
function App() {
  const [page, pageTo] = useState(0),
    [drawer, menu] = useState(false),
    [mode, modal] = useState(""),
    [selection, pick] = useState<Item>();
  const [demo, local] = useState(true),
    [user, as] = useState(members[0]),
    [people, team] = useState(members),
    [rows, store] = useState<Item[]>(localItems);
  const [msg, tell] = useState(""),
    [f, filters] = useState(defaults),
    [more, expand] = useState(false),
    [loading, wait] = useState(false);
  const epoch = useRef(0),
    timer = useRef<number>(0);
  const items = rows.filter(
    (r) => user.role !== "worker" || r.author === user.id,
  );
  const close = () => {
    modal("");
    pick(undefined);
  };
  function nav(i: number, query: Partial<typeof defaults> = {}) {
    pageTo(i);
    filters({ ...defaults, ...query });
    expand(false);
    menu(false);
    close();
    window.scrollTo(0, 0);
  }
  const notice = (s: string) => {
    clearTimeout(timer.current);
    tell(s);
    timer.current = window.setTimeout(() => tell(""), 4800);
  };
  async function reload() {
    const ticket = ++epoch.current;
    const data = await loadTeam();
    if (ticket !== epoch.current) return;
    if (demo) nav(0);
    as(data.user);
    team(data.people);
    store(data.items);
    local(false);
  }
  function logout() {
    ++epoch.current;
    db.auth.signOut({ scope: "local" }).catch(() => {});
    as(members[0]);
    team(members);
    store(localItems());
    local(true);
    nav(0);
  }
  useEffect(() => {
    if (demo) {
      const read = () => store(localItems());
      window.addEventListener("storage", read);
      return () => window.removeEventListener("storage", read);
    }
    const sync = () => {
      if (!document.hidden)
        reload().catch((e) => {
          if (
            e.message.includes("sin acceso") ||
            e.message.includes("iniciar sesión")
          )
            logout();
          notice(e.message);
        });
    };
    const id = setInterval(sync, 40000);
    window.addEventListener("focus", sync);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", sync);
    };
  }, [demo]);
  useEffect(() => {
    const back = () => {
      if (mode)
        document
          .querySelector("dialog")
          ?.dispatchEvent(new Event("cancel", { cancelable: true }));
      else if (drawer) menu(false);
      else if (page) nav(0);
      else (window as any).Android?.exit();
    };
    window.addEventListener("sumaq-back", back);
    return () => window.removeEventListener("sumaq-back", back);
  });
  const show = (r: Item) => {
    pick(r);
    modal("detail");
  };
  const add = () => {
    pick(undefined);
    modal("edit");
  };
  const goMatrix = (q: Partial<typeof defaults>) => nav(1, q);
  const account = () => modal("account");
  async function save(action: Action, data?: Entry, comment?: string) {
    const old = selection;
    if (demo) {
      const all: Item[] = localItems();
      if (old && all.find((i) => i.id === old.id)?.revision !== old.revision)
        throw Error("Hay una versión más reciente. Actualiza la matriz.");
      const r = {
        id: old?.id ?? crypto.randomUUID(),
        code: old?.code ?? Math.max(0, ...all.map((i) => i.code)) + 1,
        ...transition(user, old ?? null, action, data, comment),
      };
      const next = [r, ...all.filter((i) => i.id !== r.id)];
      storageSave(next);
      store(next);
    } else {
      await command({
        action,
        data,
        comment,
        id: old?.id,
        revision: old?.revision,
      });
      try {
        await reload();
      } catch {
        close();
        notice("Guardado. Actualiza cuando recuperes la conexión.");
        return;
      }
    }
    close();
    notice(
      action === "save"
        ? "Evaluación enviada a revisión."
        : "Estado actualizado.",
    );
    if (action === "save" && page !== 0) nav(1);
  }
  function set(k: string, v: string) {
    filters({ ...f, [k]: v });
  }
  const plan = page === 2;
  const visible = items
    .filter((r) => {
      const d = r.data;
      return (
        (!plan || ["active", "closed"].includes(r.status)) &&
        (!f.q ||
          fold([code(r), ...Object.values(d)].join(" ")).includes(fold(f.q))) &&
        (!f.area || d.area === f.area) &&
        (!f.method || f.method === d.method) &&
        (!f.status || r.status === f.status) &&
        (!f.level || score(d.method, d.initial).level === f.level) &&
        (!f.mode || (f.mode === "priority" ? urgent(r) : late(r)))
      );
    })
    .sort((a, b) =>
      plan
        ? Number(a.status === "closed") - Number(b.status === "closed") ||
          a.data.due.localeCompare(b.data.due)
        : 0,
    );
  async function download(kind: string, list = visible) {
    if (loading) return;
    wait(true);
    try {
      const file = await import("./reports");
      await file.download(kind, list, demo);
      if (mode === "export") close();
    } catch (e) {
      notice("No se pudo generar el archivo. " + (e as Error).message);
    } finally {
      wait(false);
    }
  }
  const common = {
    user,
    demo,
    close,
    change: (p: Person) => {
      as(p);
      nav(0);
    },
    reload,
    logout,
    reset: () => {
      if (
        confirm(
          "Se perderán los cambios de esta demostración local. ¿Restaurar ejemplos?",
        )
      ) {
        const x = seed();
        storageSave(x);
        store(x);
        nav(0);
      }
    },
  };
  const activeFilters = Object.values(f).some(Boolean);
  return (
    <>
      {drawer && (
        <button
          className="shade"
          aria-label="Cerrar menú"
          onClick={() => menu(false)}
        />
      )}
      <aside className={drawer ? "show" : ""}>
        <div className="brand">
          <img src="./sumaq.png" alt="" />
          <div>
            Sumaq <span>IPERC</span>
          </div>
        </div>
        <nav>
          {pages.map((title, i) => {
            const Icon = icons[i];
            if (i === 3 && user.role === "worker") return null;
            return (
              <div key={i}>
                {(i === 0 || i === 4) && (
                  <small>{i === 0 ? "Gestión" : "Recursos"}</small>
                )}
                <button
                  className={page === i ? "selected" : ""}
                  onClick={() => nav(i)}
                >
                  <Icon />
                  {title}
                </button>
              </div>
            );
          })}
        </nav>
        <div className="sideFoot">
          {!(window as any).Android && (
            <a
              className="appLink"
              href="https://github.com/shonales/sumaq-iperc/releases/latest/download/Sumaq-IPERC.apk"
            >
              <Smartphone />
              Descargar APK
            </a>
          )}
          <button
            className="profile"
            onClick={() => {
              menu(false);
              account();
            }}
          >
            <span className="avatar">
              {user.name
                .split(" ")
                .slice(0, 2)
                .map((w) => w[0])
                .join("")}
            </span>
            <span className="truncate">
              <b>{user.name}</b>
              <small>{roles[user.role]}</small>
            </span>
            <ChevronsUpDown size={16} />
          </button>
        </div>
      </aside>
      <main>
        <header className="top">
          <button
            className="mobile icon"
            onClick={() => menu(true)}
            aria-label="Abrir menú"
          >
            <Menu />
          </button>
          <div className="university">
            <Landmark />
            <b>Universidad Nacional de Juliaca</b>
          </div>
          <b className="mobile">Sumaq IPERC</b>
          <div className="spacer" />
          {demo ? (
            <>
              <button className="mode" onClick={account}>
                Modo demo
              </button>
              <button className="login" onClick={() => modal("login")}>
                <LogIn />
                Iniciar sesión
              </button>
            </>
          ) : (
            <button
              className="mode"
              onClick={() =>
                reload()
                  .then(() => notice("Matriz actualizada."))
                  .catch((e) => notice(e.message))
              }
            >
              <CloudCheck />
              En línea
              <RefreshCw size={14} />
            </button>
          )}
          <button
            title="Alertas"
            aria-label="Alertas"
            className="icon bell"
            onClick={() => modal("alerts")}
          >
            <Bell />
            {items.some((r) => urgent(r) || late(r)) && <i />}
          </button>
        </header>
        <div className="content">
          {page === 0 && (
            <Dashboard items={items} filter={goMatrix} open={show} add={add} />
          )}
          {(page === 1 || plan) && (
            <>
              <div className="line pageTitle">
                <div>
                  <h1>{pages[page]}</h1>
                  <p>
                    {plan
                      ? "Seguimiento de controles aprobados y verificados"
                      : "Identificación de peligros, evaluación y control de riesgos"}
                  </p>
                </div>
                <div className="row">
                  <button
                    disabled={!visible.length}
                    onClick={() => modal("export")}
                  >
                    <Download />
                    Exportar
                  </button>
                  {!plan && (
                    <button className="primary" onClick={add}>
                      <Plus />
                      Nueva evaluación
                    </button>
                  )}
                </div>
              </div>
              <section className={plan ? "panel matrix plan" : "panel matrix"}>
                <div className="filters row wrap">
                  <div className="search">
                    <Search />
                    <input
                      aria-label="Buscar"
                      placeholder="Buscar área, peligro o actividad"
                      value={f.q}
                      onChange={(e) => set("q", e.target.value)}
                    />
                  </div>
                  <Select
                    label="Estado"
                    value={f.status}
                    onChange={(v) => set("status", v)}
                    options={{
                      "": "Todos los estados",
                      ...(plan
                        ? { active: states.active, closed: states.closed }
                        : states),
                    }}
                  />
                  <button onClick={() => expand(!more)}>
                    <SlidersHorizontal />
                    Filtros
                  </button>
                  {activeFilters && (
                    <button className="text" onClick={() => filters(defaults)}>
                      Limpiar
                    </button>
                  )}
                </div>
                {(more || f.mode || f.level) && (
                  <div className="filters row wrap second">
                    <Select
                      label="Área"
                      value={f.area}
                      options={{
                        "": "Todas las áreas",
                        ...Object.fromEntries(
                          items.map((r) => [r.data.area, r.data.area]),
                        ),
                      }}
                      onChange={(v) => set("area", v)}
                    />
                    <Select
                      label="Método"
                      options={{ "": "Todos los métodos", ...methods }}
                      value={f.method}
                      onChange={(v) => filters({ ...f, method: v, level: "" })}
                    />
                    <Select
                      label="Nivel"
                      value={f.level}
                      options={{
                        "": "Todos los niveles",
                        ...Object.fromEntries(
                          (f.method
                            ? levels[f.method as Method]
                            : Object.values(levels).flat()
                          ).map((t) => [t, t]),
                        ),
                      }}
                      onChange={(v) => set("level", v)}
                    />
                    <Select
                      label="Prioridad"
                      value={f.mode}
                      options={{
                        "": "Cualquier prioridad",
                        priority: "Prioritarios",
                        late: "Fuera de plazo",
                      }}
                      onChange={(v) => set("mode", v)}
                    />
                  </div>
                )}
                <div className="tableWrap">
                  <table>
                    <thead>
                      <tr>
                        {(plan
                          ? [
                              "Control propuesto",
                              "Responsable",
                              "Plazo",
                              "Residual",
                              "Estado",
                              "",
                            ]
                          : [
                              "Área y actividad",
                              "Peligro",
                              "Actual",
                              "Residual",
                              "Estado",
                              "",
                            ]
                        ).map((x) => (
                          <th key={x}>{x}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((r) => {
                        const d = r.data;
                        return (
                          <tr key={r.id} onClick={() => show(r)}>
                            <td>
                              <button className="cell">
                                <b>{plan ? d.measure : d.area}</b>
                                <small>
                                  {code(r)} · {plan ? d.area : d.activity}
                                </small>
                              </button>
                            </td>
                            <td>
                              {plan ? d.responsible : d.hazard}
                              <small>
                                {plan ? d.activity : methods[d.method]}
                              </small>
                            </td>
                            <td>
                              {plan ? (
                                <span className={late(r) ? "overdue" : ""}>
                                  {dt(d.due)}
                                  {late(r) && " · Vencido"}
                                </span>
                              ) : (
                                <Badge data={d} />
                              )}
                            </td>
                            <td>
                              <Badge data={d} res />
                            </td>
                            <td>
                              <Status s={r.status} />
                            </td>
                            <td>
                              <ChevronRight size={18} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {!visible.length && (
                  <div className="empty">
                    <Search />
                    <h3>Sin resultados</h3>
                    <p>
                      {activeFilters
                        ? "Prueba a quitar los filtros."
                        : plan
                          ? "Los planes aparecerán al aprobar una evaluación."
                          : "Crea tu primera evaluación."}
                    </p>
                  </div>
                )}
                <div className="total">
                  {visible.length}{" "}
                  {visible.length === 1 ? "registro" : "registros"} ·{" "}
                  {demo ? "Demostración local" : "Espacio del equipo"}
                </div>
              </section>
            </>
          )}
          {page === 3 && (
            <Team
              user={user}
              people={people}
              demo={demo}
              open={account}
              reload={reload}
            />
          )}
          {page === 4 && <Guide />}
          {page === 5 && (
            <>
              <div className="pageTitle">
                <h1>Ayuda y manuales</h1>
                <p>
                  Universidad Nacional de Juliaca · Sistemas Integrados de
                  Gestión
                </p>
              </div>
              <div className="panel pad">
                <h2>Cómo empezar</h2>
                <ol>
                  <li>
                    En <b>Nueva evaluación</b> identifica el peligro y a quién
                    afecta. En modo demo puedes elegir un ejemplo.
                  </li>
                  <li>
                    Valora el riesgo actual, plantea medidas y estima el
                    residual. Envía la ficha a revisión.
                  </li>
                  <li>
                    Abre la evaluación como supervisor para aprobar el plan o
                    devolverlo con observaciones.
                  </li>
                  <li>
                    En <b>Plan de acción</b> verifica el resultado con
                    evidencia. Descarga la matriz filtrada desde <b>Exportar</b>
                    .
                  </li>
                </ol>
                <button
                  className="primary"
                  disabled={loading}
                  onClick={() => download("manual")}
                >
                  <FileText />
                  Manual de usuario y administración
                </button>
                <p>
                  La demostración se guarda en este dispositivo. Inicia sesión
                  para trabajar en la base compartida. Al recargar la página
                  tendrás que identificarte de nuevo.
                </p>
              </div>
              <div className="panel pad">
                <h2>Sobre Sumaq IPERC</h2>
                <p>
                  Proyecto académico de la Unidad II. Los ejemplos son
                  ficticios. Los registros no constituyen una evaluación oficial
                  ni autorizan tareas peligrosas.
                </p>
                <button onClick={() => nav(4)}>Consultar metodología</button>
              </div>
            </>
          )}
          <div className="foot">
            Sumaq IPERC · Proyecto académico UNAJ
            {demo ? " · Datos de demostración" : ""}
          </div>
        </div>
      </main>
      {mode === "edit" && (
        <Editor
          item={selection}
          close={close}
          save={(d) => save("save", d)}
          demo={demo}
        />
      )}
      {mode === "detail" && selection && (
        <Detail
          r={selection}
          people={people}
          user={user}
          close={close}
          edit={() => modal("edit")}
          act={(a, c) => save(a, undefined, c)}
          download={() => download("pdf", [selection])}
        />
      )}
      {["account", "login"].includes(mode) && (
        <Account {...common} login={mode === "login"} />
      )}
      {mode === "export" && (
        <Modal title="Exportar matriz" close={close}>
          <div className="body stack">
            <p>
              Se incluyen los {visible.length} registros visibles con los
              filtros actuales.
            </p>
            <button disabled={loading} onClick={() => download("excel")}>
              <FileSpreadsheet />
              Libro Excel (.xlsx)
            </button>
            <button disabled={loading} onClick={() => download("pdf")}>
              <FileText />
              Informe PDF
            </button>
          </div>
        </Modal>
      )}
      {mode === "alerts" && (
        <Modal title="Alertas de prevención" close={close}>
          <div className="body stack">
            <p>
              Los conteos excluyen los controles verificados. Una evaluación
              puede aparecer en ambas listas.
            </p>
            <button onClick={() => goMatrix({ mode: "priority" })}>
              <TriangleAlert />
              {items.filter(urgent).length} riesgos prioritarios
            </button>
            <button onClick={() => goMatrix({ mode: "late" })}>
              <Clock3 />
              {items.filter(late).length} fuera de plazo
            </button>
          </div>
        </Modal>
      )}
      {msg && (
        <div role="status" className="toast">
          <Info />
          {msg}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
