import { useEffect, useRef, type ReactNode } from "react";
import {
  X,
  FlaskConical,
  LibraryBig,
  Monitor,
  School,
  Utensils,
  Wrench,
  Trees,
  Building2,
  ChevronDown,
  TriangleAlert,
  Check,
} from "lucide-react";
import {
  type Entry,
  type Item,
  type State,
  type Method,
  states,
  score,
  grids,
  hints,
  factors,
  methods,
} from "./model";
export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header className="line">
        <h2>{title}</h2>
        <button className="icon" aria-label="Cerrar" onClick={close}>
          <X />
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Select({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Record<string, string> | string[];
  label: string;
}) {
  const list = Array.isArray(options)
    ? options.map((x) => [x, x])
    : Object.entries(options);
  return (
    <span className="select">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {list.map(([v, x]) => (
          <option key={v} value={v}>
            {x}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </span>
  );
}
export const dt = (date: string, year = true) =>
  new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: year ? "numeric" : undefined,
    timeZone: "America/Lima",
  })
    .format(new Date(date.length === 10 ? date + "T12:00:00Z" : date))
    .replaceAll(".", "");
export const code = (item: Item) => "IP-" + String(item.code).padStart(3, "0");
export function AreaIcon({ area }: { area: string }) {
  const pair = (
    [
      [/quím/i, FlaskConical, "aqua"],
      [/bibli/i, LibraryBig, "violet"],
      [/cómput/i, Monitor, "sky"],
      [/pabell/i, School, "amber"],
      [/taller/i, Wrench, "peach"],
      [/comedor/i, Utensils, "peach"],
      [/verde/i, Trees, "aqua"],
    ] as const
  ).find(([re]) => re.test(area));
  const [, Icon, color] = pair ?? [null, Building2, "sky"];
  return (
    <span className={"areaIcon " + color}>
      <Icon size={20} />
    </span>
  );
}
export function Status({ s }: { s: State }) {
  return (
    <span className={"state " + s}>
      {s === "closed" ? <Check size={15} /> : <i />}
      {states[s]}
    </span>
  );
}
export function Badge({ data, res = false }: { data: Entry; res?: boolean }) {
  const x = score(data.method, res ? data.residual : data.initial);
  return (
    <span className={"badge " + x.tone} title={x.formula + " = " + x.n}>
      <b>{x.n}</b>
      {x.level}
    </span>
  );
}
export function RiskGrid({
  m,
  a,
  change,
}: {
  m: Method;
  a: number[];
  change?: (a: number[]) => void;
}) {
  const x = score(m, a),
    cols = m === "unaj" ? 9 : 5,
    rows = m === "unaj" ? 3 : 5;
  const table = Array.from({ length: rows }, (_, i) =>
    m === "ae" ? i + 1 : rows - i,
  );
  const prob = m === "unaj" ? a[0] + a[1] + a[2] + a[3] : a[0];
  return (
    <div className="gridScore">
      <div className="line">
        <b>
          {x.formula} = {x.n}
        </b>
        <span className={"badge " + x.tone}>{x.level}</span>
      </div>
      <div
        className="cells"
        style={{ gridTemplateColumns: "18px repeat(" + cols + ", 1fr)" }}
      >
        {table.map((s) => (
          <div className="flat" key={s}>
            <b>{s}</b>
            {Array.from({ length: cols }, (_, j) => {
              const p = j + (m === "unaj" ? 4 : 1),
                v = score(m, m === "unaj" ? [p - 3, 1, 1, 1, s] : [p, s]);
              return (
                <button
                  type="button"
                  disabled={!change || m === "unaj"}
                  aria-label={
                    "Probabilidad " +
                    (m === "ae" ? "ABCDE"[j] : p) +
                    ", severidad " +
                    s
                  }
                  className={
                    v.tone + (prob === p && a.at(-1) === s ? " chosen" : "")
                  }
                  key={p}
                  onClick={() => change?.([p, s])}
                >
                  {m === "ae" ? grids[s - 1][j] : v.n}
                </button>
              );
            })}
          </div>
        ))}
        <span />
        {Array.from({ length: cols }, (_, i) => (
          <b key={i}>{m === "ae" ? "ABCDE"[i] : i + (m === "unaj" ? 4 : 1)}</b>
        ))}
      </div>
      <small>
        Vertical · Severidad &nbsp; / &nbsp; Horizontal · Probabilidad
      </small>
      {x.urgent && (
        <p className="warning">
          <TriangleAlert size={17} />
          {m === "sig"
            ? "Crítico. Requiere acción inmediata."
            : "Prioridad máxima. Comunica el peligro a SST."}
        </p>
      )}
    </div>
  );
}
export function Rating({
  m,
  a,
  set,
}: {
  m: Method;
  a: number[];
  set: (a: number[]) => void;
}) {
  return (
    <>
      <div className="rating">
        <div>
          {factors[m].map(([label, ...options], i) => (
            <label key={label}>
              {label}
              <Select
                label={label}
                value={String(a[i])}
                onChange={(v) => set(a.map((n, k) => (k === i ? +v : n)))}
                options={Object.fromEntries(
                  options.map((text, j) => [
                    j + 1,
                    (m === "ae" && !i ? "ABCDE"[j] : j + 1) + " · " + text,
                  ]),
                )}
              />
            </label>
          ))}
        </div>
        <RiskGrid m={m} a={a} change={set} />
      </div>
      <p className="hint">{hints[m]}</p>
    </>
  );
}
export function ScoreText({ d, a }: { d: Entry; a: number[] }) {
  const x = score(d.method, a);
  return (
    <div>
      <small>{methods[d.method]}</small>
      <div className="row">
        <b>
          {x.formula} = {x.n}
        </b>
        <span className={"badge " + x.tone}>{x.level}</span>
      </div>
    </div>
  );
}
