import { useRef, useState } from "react";
import { Save, Check, TriangleAlert } from "lucide-react";
import {
  type Entry,
  type Item,
  type Method,
  controls,
  types,
  situations,
  empty,
  methods,
  score,
  validate,
} from "./model";

import { Modal, Select, Rating, ScoreText, code } from "./ui";
const steps = [
  "Identificación",
  "Riesgo actual",
  "Controles",
  "Riesgo residual",
];
export function Editor({
  item,
  close,
  save,
  areas,
  fixedArea,
  preferred,
}: {
  item?: Item;
  close: () => void;
  save: (data: Entry) => Promise<void>;
  areas: string[];
  fixedArea: string | null;
  preferred: string;
}) {
  const [d, set] = useState<Entry>(
      item?.data ?? { ...empty(), area: fixedArea ?? preferred },
    ),
    [step, go] = useState(0),
    [err, error] = useState(""),
    [busy, lock] = useState(false);
  const [dirty, mark] = useState(false),
    [cancel, confirm] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  function patch(p: Partial<Entry>) {
    set({ ...d, ...p });
    mark(true);
    error("");
  }
  function move(i: number) {
    error("");
    go(i);
    if (top.current) top.current.scrollTop = 0;
  }
  function field(k: keyof Entry, name: string, example: string, long = false) {
    const attrs = {
      placeholder: example,
      readOnly: k === "area" && !!fixedArea,
      required: true,
      maxLength: 500,
      value: d[k] as string,
      onChange: (e: { target: { value: string } }) =>
        patch({ [k]: e.target.value }),
    };
    return (
      <label className={long ? "all" : ""}>
        {name}
        {long ? (
          <textarea {...attrs} rows={2} />
        ) : (
          <input {...attrs} list={k === "area" ? "areas" : undefined} />
        )}
      </label>
    );
  }
  function exit() {
    if (!busy) dirty ? confirm(true) : close();
  }
  const current = score(d.method, d.initial),
    after = score(d.method, d.residual);
  return (
    <Modal
      wide
      title={item ? "Editar " + code(item) : "Nueva evaluación"}
      close={exit}
    >
      <form
        className="editor"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          if (cancel) {
            confirm(false);
            return;
          }
          if (step < 3) {
            move(step + 1);
            return;
          }
          lock(true);
          try {
            await save(validate(d));
          } catch (e) {
            error((e as Error).message);
          } finally {
            lock(false);
          }
        }}
      >
        <nav className="steps">
          {steps.map((x, i) => (
            <button
              type="button"
              key={x}
              disabled={i >= step}
              className={i === step ? "activeStep" : i < step ? "past" : ""}
              onClick={() => move(i)}
            >
              <span>{i < step ? <Check size={15} /> : i + 1}</span>
              <b>{x}</b>
            </button>
          ))}
        </nav>
        <div ref={top} className="body scroll">
          {step === 0 && (
            <>
              <h3>¿Dónde se realiza la actividad?</h3>
              <div className="fields">
                {field("area", "Área o ambiente", "Elige o escribe el área")}
                <datalist id="areas">
                  {areas.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </datalist>
                {field("process", "Proceso", "Indica el proceso")}
                {field("position", "Puesto de trabajo", "Puesto evaluado")}
                <label>
                  Tipo de tarea
                  <Select
                    label="Tipo de tarea"
                    options={situations}
                    value={d.situation}
                    onChange={(situation) => patch({ situation })}
                  />
                </label>
                {field("activity", "Actividad", "Describe la tarea concreta")}
                <label>
                  Tipo de peligro
                  <Select
                    label="Tipo de peligro"
                    options={{
                      "": "Selecciona un tipo",
                      ...Object.fromEntries(types.map((x) => [x, x])),
                    }}
                    value={d.type}
                    onChange={(type) => patch({ type })}
                  />
                </label>
                {field(
                  "hazard",
                  "Peligro · fuente o situación",
                  "Identifica la fuente del daño",
                )}
                {field(
                  "risk",
                  "Riesgo · qué podría ocurrir",
                  "Describe el evento posible",
                )}
                {field(
                  "harm",
                  "Consecuencia · daño posible",
                  "Indica el daño previsto",
                )}
                {field(
                  "consultation",
                  "Consulta y condiciones de exposición",
                  "Aportes del equipo del puesto evaluado",
                )}
              </div>
              <p className="hint">
                Considera emergencias, accesibilidad y necesidades específicas
                sin registrar información médica personal.
              </p>
            </>
          )}
          {step === 1 && (
            <>
              <h3>Evalúa el riesgo con los controles actuales</h3>
              <div className="fields">
                {field(
                  "existing",
                  "Controles existentes",
                  "Describe las medidas comprobadas o indica que no hay controles.",
                  true,
                )}
                <label className="all">
                  Método de evaluación
                  <Select
                    label="Método de evaluación"
                    options={methods}
                    value={d.method}
                    onChange={(v) => {
                      const a = v === "unaj" ? [2, 2, 2, 2, 2] : [3, 3];
                      patch({ method: v as Method, initial: a, residual: a });
                    }}
                  />
                </label>
              </div>
              <Rating
                m={d.method}
                a={d.initial}
                set={(initial) => patch({ initial, residual: initial })}
              />
            </>
          )}
          {step === 2 && (
            <>
              <h3>Define cómo se controlará el riesgo</h3>
              <p className="hint">
                Selecciona una o más medidas en orden de prioridad. Considera
                primero eliminar el peligro.
              </p>
              <div className="checks">
                {controls.map((h, i) => (
                  <label key={h}>
                    <input
                      type="checkbox"
                      checked={d.hierarchy.includes(h)}
                      onChange={() =>
                        patch({
                          hierarchy: controls.filter((x) =>
                            x === h
                              ? !d.hierarchy.includes(x)
                              : d.hierarchy.includes(x),
                          ),
                        })
                      }
                    />
                    <span>
                      {i + 1}. {h}
                    </span>
                  </label>
                ))}
              </div>
              <div className="fields">
                {field(
                  "measure",
                  "Medidas propuestas",
                  "Qué se hará y cómo se comprobará su eficacia",
                  true,
                )}
                {field(
                  "responsible",
                  "Responsable de la acción",
                  "Nombre o cargo",
                )}
                <label>
                  Fecha límite
                  <input
                    required
                    type="date"
                    min="2000-01-01"
                    max="2199-12-31"
                    value={d.due}
                    onChange={(e) => patch({ due: e.target.value })}
                  />
                </label>
              </div>
              {current.urgent && (
                <p className="warning">
                  <TriangleAlert />
                  Prioridad máxima. Comunica el peligro de inmediato.
                </p>
              )}
            </>
          )}
          {step === 3 && (
            <>
              <h3>Estima el riesgo tras aplicar los controles</h3>
              <p className="hint">
                La estimación debe contrastarse con evidencia al verificar el
                plan.
              </p>
              <div className="example">
                <div>
                  <b>{d.area}</b>
                  <p>
                    {d.activity} · {d.hazard}
                  </p>
                </div>
                <div>
                  <small>Riesgo actual</small>
                  <ScoreText d={d} a={d.initial} />
                </div>
              </div>
              <Rating
                m={d.method}
                a={d.residual}
                set={(residual) => patch({ residual })}
              />
              {after.priority && (
                <p className="warning">
                  El residual exige revisar las medidas antes de cerrar el plan.
                </p>
              )}
              <p className="hint">
                {d.measure} · {d.responsible} · {d.due}
              </p>
            </>
          )}
        </div>
        {err && (
          <p className="error" role="alert">
            {err}
          </p>
        )}
        <footer className="line">
          {cancel ? (
            <>
              <b>¿Descartar los cambios?</b>
              <button type="button" onClick={() => confirm(false)}>
                Continuar editando
              </button>
              <button type="button" className="danger" onClick={close}>
                Descartar
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => (step ? move(step - 1) : exit())}
              >
                {step ? "Anterior" : "Cancelar"}
              </button>
              <button
                key={step}
                className="primary"
                disabled={busy}
                onClick={(e) => {
                  if (step === 0 && !d.type) {
                    e.preventDefault();
                    error("Selecciona el tipo de peligro.");
                  }
                  if (step === 2 && !d.hierarchy.length) {
                    e.preventDefault();
                    error("Selecciona al menos una medida de control.");
                  }
                }}
              >
                {step === 3 && <Save />}
                {busy
                  ? "Guardando…"
                  : step === 3
                    ? "Enviar a revisión"
                    : "Continuar"}
              </button>
            </>
          )}
        </footer>
      </form>
    </Modal>
  );
}
