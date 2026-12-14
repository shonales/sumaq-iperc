import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Table2,
  ListChecks,
  Users,
  BookOpen,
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
  LogOut,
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
import { command, db, loadTeam } from "./data";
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
import { Team, Account, Login, type Workspace } from "./Accounts";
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
const late = (r: Item) =>
  r.status !== "closed" && !!r.data.due && r.data.due < today();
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
  add?: () => void;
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
        {add ? (
          <button onClick={add} className="primary">
            <Plus />
            Nueva evaluación
          </button>
        ) : (
          <button className="primary" onClick={() => filter({})}>
            Consultar matriz
          </button>
        )}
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
              {add && <button onClick={add}>Crear evaluación</button>}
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
              ? "A mide personas expuestas, B procedimientos, C capacitación y D frecuencia de exposición. Cada índice va de 1 a 3, igual que la severidad. Referencia del anexo 7 de la UNAJ."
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
              Distingue la fuente de daño, el evento que podría ocurrir y su
              consecuencia. Consulta al personal del puesto.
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
  const [workspace, enter] = useState<Workspace>();
  useEffect(() => {
    if (!workspace) {
      const back = () => (window as any).Android?.exit();
      window.addEventListener("sumaq-back", back);
      return () => window.removeEventListener("sumaq-back", back);
    }
  }, [workspace]);
  return workspace ? (
    <WorkspaceView initial={workspace} leave={() => enter(undefined)} />
  ) : (
    <Login enter={enter} />
  );
}
function WorkspaceView({
  initial,
  leave,
}: {
  initial: Workspace;
  leave: () => void;
}) {
  const [page, pageTo] = useState(0),
    [drawer, menu] = useState(false),
    [mode, modal] = useState(""),
    [selection, pick] = useState<Item>();
  const [user, as] = useState(initial.user),
    [people, team] = useState(initial.people),
    [items, store] = useState(initial.items);
  const areas = [
    ...new Set([
      ...items.map((r) => r.data.area),
      ...people.flatMap((p) => (p.area ? [p.area] : [])),
    ]),
  ].sort((a, b) => a.localeCompare(b, "es"));
  const writable = user.role !== "reader";
  const [msg, tell] = useState(""),
    [f, filters] = useState(defaults),
    [more, expand] = useState(false),
    [loading, wait] = useState(false);
  const epoch = useRef(0),
    timer = useRef<number>(0);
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
    if (
      data.user.id !== user.id ||
      data.user.area !== user.area ||
      data.user.role !== user.role ||
      data.user.must_change
    ) {
      logout();
      return;
    }
    as(data.user);
    team(data.people);
    store(data.items);
  }
  function logout() {
    ++epoch.current;
    db.auth.signOut({ scope: "local" }).catch(() => {});
    leave();
  }
  useEffect(() => {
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
    const id = setInterval(sync, 30000);
    window.addEventListener("focus", sync);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", sync);
    };
  }, []);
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
    {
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
      await file.download(kind, list);
      if (mode === "export") close();
    } catch (e) {
      notice("No se pudo generar el archivo. " + (e as Error).message);
    } finally {
      wait(false);
    }
  }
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
            if (i === 3 && user.role !== "admin") return null;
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
            <img className="unaj" src="./unaj.png" alt="UNAJ" />
            <b>Universidad Nacional de Juliaca</b>
          </div>
          <img className="mobile unaj" src="./unaj.png" alt="UNAJ" />
          <div className="spacer" />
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
          <button
            title="Alertas"
            aria-label="Alertas"
            className="icon bell"
            onClick={() => modal("alerts")}
          >
            <Bell />
            {items.some((r) => urgent(r) || late(r)) && <i />}
          </button>
          <button
            className="icon"
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            onClick={logout}
          >
            <LogOut />
          </button>
        </header>
        <div className="content">
          {user.area && (
            <div className="scopeNote">
              <b>{roles[user.role]}</b>
              <span>{user.area}</span>
            </div>
          )}
          {page === 0 && (
            <Dashboard
              items={items}
              filter={goMatrix}
              open={show}
              add={writable ? add : undefined}
            />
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
                  {!plan && writable && (
                    <button className="primary" onClick={add}>
                      <Plus />
                      Nueva evaluación
                    </button>
                  )}
                </div>
              </div>
              {!plan && (
                <div className="areaBar">
                  <label>
                    Matriz por área
                    <Select
                      label="Matriz por área"
                      value={f.area}
                      onChange={(area) => filters({ ...defaults, area })}
                      options={{
                        "": "Todas las áreas disponibles",
                        ...Object.fromEntries(areas.map((a) => [a, a])),
                      }}
                    />
                  </label>
                  <span>
                    {visible.length} {visible.length === 1 ? "ficha" : "fichas"}{" "}
                    · {user.area ?? areas.length + " áreas"}
                  </span>
                </div>
              )}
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
                    {plan && (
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
                    )}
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
                          : writable
                            ? "Crea tu primera evaluación."
                            : "Todavía no hay fichas para consultar en tu área."}
                    </p>
                  </div>
                )}
                <div className="total">
                  {visible.length}{" "}
                  {visible.length === 1 ? "registro" : "registros"} ·{" "}
                  {f.area || user.area || "Todas las áreas"}
                </div>
              </section>
            </>
          )}
          {page === 3 && user.role === "admin" && (
            <Team people={people} areas={areas} reload={reload} />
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
                    afecta. Verifica el área antes de guardar.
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
                  El acceso requiere internet. Los permisos dependen del rol y
                  del área asignada. Cierra la sesión al terminar.
                </p>
              </div>
              <div className="panel pad">
                <h2>Sobre Sumaq IPERC</h2>
                <p>
                  Sistemas Integrados de Gestión · Unidad II. Las fichas
                  documentales requieren consulta y validación de SST. La
                  aplicación no autoriza actividades peligrosas.
                </p>
                <p>
                  <b>Integrantes</b> · M. A. J. A. y T. C. E. R.
                </p>
                <button onClick={() => nav(4)}>Consultar metodología</button>
              </div>
            </>
          )}
          <div className="foot">
            Sumaq IPERC · Proyecto académico UNAJ · Unidad II
          </div>
        </div>
      </main>
      {mode === "edit" && (
        <Editor
          item={selection}
          close={close}
          save={(d) => save("save", d)}
          areas={areas}
          fixedArea={selection?.data.area ?? user.area}
          preferred={page === 1 ? f.area : ""}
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
      {mode === "account" && (
        <Account user={user} close={close} logout={logout} />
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
