import { useState } from "react";
import {
  LogOut,
  KeyRound,
  UserPlus,
  Eye,
  EyeOff,
  ShieldCheck,
  FileText,
  Smartphone,
  LockKeyhole,
  Settings2,
} from "lucide-react";
import { Modal, Select } from "./ui";
import { roles, type Person, type Role } from "./model";
import { db, account, command, loadTeam } from "./data";
const rights = {
  worker:
    "Consulta y exporta su área. Registra fichas y edita las propias en revisión u observadas.",
  supervisor:
    "Consulta y exporta su área. Registra, corrige, aprueba, devuelve, verifica y reabre sus fichas y las de su área.",
  reader:
    "Consulta y exporta la matriz de su área. Sin permisos de registro, edición o aprobación.",
  admin:
    "Administra cuentas y permisos. Registra, revisa, exporta y supervisa todas las áreas.",
};
function Secret({
  label = "Contraseña",
  name = "password",
  login = false,
}: {
  label?: string;
  name?: string;
  login?: boolean;
}) {
  const [reveal, show] = useState(false);
  return (
    <label>
      {label}
      <span className="secretBox">
        <input
          name={name}
          autoCapitalize="none"
          required
          minLength={login ? 1 : 12}
          maxLength={64}
          autoComplete={login ? "current-password" : "new-password"}
          type={reveal ? "text" : "password"}
          placeholder={
            login ? "Ingresa tu contraseña" : "De 12 a 64 caracteres"
          }
        />
        <button
          type="button"
          className="icon"
          onClick={() => show(!reveal)}
          aria-label={reveal ? "Ocultar " + label : "Mostrar " + label}
        >
          {reveal ? <EyeOff /> : <Eye />}
        </button>
      </span>
    </label>
  );
}
function Change({ done }: { done: () => void }) {
  const [msg, set] = useState(""),
    [busy, lock] = useState(false);
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const v = new FormData(e.currentTarget);
        if (v.get("password") !== v.get("again"))
          return set("Las contraseñas deben coincidir.");
        lock(true);
        set("");
        try {
          await command({ action: "change_own", password: v.get("password") });
          done();
        } catch (e) {
          set((e as Error).message);
        } finally {
          lock(false);
        }
      }}
    >
      <Secret label="Nueva contraseña" />
      <Secret label="Confirmar contraseña" name="again" />
      <small>
        Elige una clave diferente. Al guardar tendrás que iniciar sesión
        nuevamente.
      </small>
      {msg && (
        <p role="alert" className="error">
          {msg}
        </p>
      )}
      <button disabled={busy} className="primary">
        <KeyRound />
        {busy ? "Guardando…" : "Guardar contraseña"}
      </button>
    </form>
  );
}
export type Workspace = Awaited<ReturnType<typeof loadTeam>>;
export function Login({ enter }: { enter: (data: Workspace) => void }) {
  const [msg, set] = useState(""),
    [busy, lock] = useState(false),
    [change, force] = useState(false),
    [ok, note] = useState("");
  async function back(success = false) {
    await db.auth.signOut({ scope: "local" }).catch(() => {});
    force(false);
    set("");
    note(
      success
        ? "Contraseña actualizada. Inicia sesión con tu nueva clave."
        : "",
    );
  }
  async function manual() {
    try {
      const r = await import("./reports");
      await r.download("manual", []);
    } catch {
      set("No se pudo abrir el manual. Revisa la conexión.");
    }
  }
  return (
    <div className="accessPage">
      <div className="accessCard">
        <section className="accessArt">
          <div className="accessUni">
            <img src="./unaj.png" alt="UNAJ" />
            <b>
              Universidad Nacional
              <br />
              de Juliaca
            </b>
          </div>
          <div className="intro">
            <h1>
              Gestión de riesgos
              <br /> laborales
            </h1>
            <p>
              Identificación de peligros, evaluación de riesgos y medidas de
              control.
            </p>
          </div>
        </section>
        <section className="accessForm">
          <div className="brand">
            <img src="./sumaq.png" alt="" />
            <div>
              Sumaq <span>IPERC</span>
            </div>
          </div>
          <h2>{change ? "Cambia tu clave temporal" : "Iniciar sesión"}</h2>
          <p>
            {change
              ? "Define una contraseña personal para acceder a tu área."
              : "Usa el usuario asignado por administración."}
          </p>
          {change ? (
            <>
              <Change done={() => back(true)} />
              <button className="text" onClick={() => back()}>
                Volver al acceso
              </button>
            </>
          ) : (
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                set("");
                note("");
                lock(true);
                const v = new FormData(e.currentTarget);
                try {
                  const auth = await db.auth.signInWithPassword({
                    email: account(String(v.get("user"))),
                    password: String(v.get("password")),
                  });
                  if (auth.error)
                    throw Error(
                      "Revisa tu usuario, contraseña y conexión a internet.",
                    );
                  const data = await loadTeam();
                  if (data.user.must_change) force(true);
                  else enter(data);
                } catch (e) {
                  await db.auth.signOut({ scope: "local" }).catch(() => {});
                  set((e as Error).message);
                } finally {
                  lock(false);
                }
              }}
            >
              <label>
                Usuario
                <input
                  name="user"
                  required
                  autoCapitalize="none"
                  autoComplete="username"
                  placeholder="Ingresa tu usuario"
                />
              </label>
              <Secret login />
              {ok && <p className="notice">{ok}</p>}
              {msg && (
                <p className="error" role="alert">
                  {msg}
                </p>
              )}
              <button disabled={busy} className="primary">
                <LockKeyhole />
                {busy ? "Verificando…" : "Ingresar"}
              </button>
            </form>
          )}
          <div className="accessLinks">
            <button className="text" onClick={manual}>
              <FileText />
              Manual de uso
            </button>
            {!(window as any).Android && (
              <a href="https://github.com/shonales/sumaq-iperc/releases/latest/download/Sumaq-IPERC.apk">
                <Smartphone />
                APK Android
              </a>
            )}
          </div>
          {!change && (
            <details>
              <summary>¿Necesitas ayuda para ingresar?</summary>
              <small>
                Pide al administrador de Sumaq que compruebe tu usuario y área o
                que restablezca la contraseña. El acceso requiere internet.
              </small>
            </details>
          )}
        </section>
      </div>
      <small className="creditLine">
        Sistemas Integrados de Gestión · Unidad II · Proyecto académico
      </small>
    </div>
  );
}
export function Account({
  user,
  close,
  logout,
}: {
  user: Person;
  close: () => void;
  logout: () => void;
}) {
  return (
    <Modal title="Mi cuenta" close={close}>
      <div className="body scroll">
        <div className="example">
          <div>
            <h3>{user.name}</h3>
            <p>
              @{user.username} · {roles[user.role]}
            </p>
            <small>{user.area ?? "Todas las áreas"}</small>
          </div>
          <ShieldCheck />
        </div>
        <p>{rights[user.role]}</p>
        <h3>Cambiar contraseña</h3>
        <Change done={logout} />
        <button className="light" onClick={logout}>
          <LogOut />
          Cerrar sesión
        </button>
      </div>
    </Modal>
  );
}
export function Team({
  people,
  areas,
  reload,
}: {
  people: Person[];
  areas: string[];
  reload: () => Promise<void>;
}) {
  const [edit, show] = useState<Person | "new" | null>(null),
    [key, setKey] = useState(false),
    [msg, notify] = useState(""),
    [busy, lock] = useState(false),
    [role, setRole] = useState<Role>("worker");
  function open(p: Person | "new" | null, k = false) {
    setKey(k);
    setRole(p && p !== "new" ? p.role : "worker");
    notify("");
    show(p);
  }
  async function run(body: Record<string, unknown>) {
    notify("");
    lock(true);
    try {
      await command(body);
      await reload();
      show(null);
      notify("Cambios guardados.");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <div className="line pageTitle">
        <div>
          <h1>Equipo</h1>
          <p>Personas, áreas y permisos</p>
        </div>
        <button className="primary" onClick={() => open("new")}>
          <UserPlus />
          Nueva cuenta
        </button>
      </div>
      <div className="panel">
        {people.map((p) => (
          <div key={p.id} className="person row wrap">
            <span className="avatar">{p.name[0]}</span>
            <div className="spacer">
              <b>{p.name}</b>
              <small>
                @{p.username} · {roles[p.role]} · {p.area ?? "Todas las áreas"}
              </small>
              <small>
                {!p.active
                  ? "Suspendida"
                  : p.must_change
                    ? "Cambio de clave pendiente"
                    : "Activa"}
              </small>
            </div>
            {p.role !== "admin" && (
              <>
                <button disabled={busy} onClick={() => open(p)}>
                  <Settings2 />
                  Permisos
                </button>
                <button disabled={busy} onClick={() => open(p, true)}>
                  <KeyRound />
                  Clave
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        (p.active ? "¿Suspender" : "¿Reactivar") +
                          " el acceso de " +
                          p.name +
                          "?",
                      )
                    )
                      run({
                        id: p.id,
                        action: "access",
                        role: p.role,
                        area: p.area,
                        active: !p.active,
                      });
                  }}
                >
                  {p.active ? "Suspender" : "Reactivar"}
                </button>
              </>
            )}
          </div>
        ))}
      </div>
      {msg && !edit && <p role="status">{msg}</p>}
      <div className="panel pad">
        <h2>Permisos por rol</h2>
        <dl>
          {Object.entries(roles).map(([r, name]) => (
            <div key={r}>
              <dt>{name}</dt>
              <dd>{rights[r as Role]}</dd>
            </div>
          ))}
        </dl>
      </div>
      {edit && (
        <Modal
          title={
            edit === "new"
              ? "Nueva cuenta"
              : (key ? "Restablecer clave" : "Permisos") + " · " + edit.name
          }
          close={() => open(null)}
        >
          <form
            className="body stack scroll"
            onSubmit={(e) => {
              e.preventDefault();
              const form = Object.fromEntries(new FormData(e.currentTarget));
              if (
                edit !== "new" &&
                !confirm(
                  key
                    ? "¿Reemplazar la clave anterior?"
                    : "¿Aplicar permisos y cerrar la sesión anterior?",
                )
              )
                return;
              run(
                edit === "new"
                  ? { action: "create", role, ...form }
                  : key
                    ? { action: "password", id: edit.id, ...form }
                    : {
                        action: "access",
                        id: edit.id,
                        role,
                        active: edit.active,
                        ...form,
                      },
              );
            }}
          >
            {edit === "new" && (
              <>
                <label>
                  Nombre completo
                  <input name="name" minLength={2} maxLength={80} required />
                </label>
                <label>
                  Usuario
                  <input
                    name="username"
                    autoCapitalize="none"
                    required
                    pattern={"[a-z0-9._\\-]{3,30}"}
                  />
                  <small>
                    De 3 a 30 caracteres. Usa minúsculas, números, puntos o
                    guiones.
                  </small>
                </label>
              </>
            )}
            {!key && (
              <>
                <label>
                  Rol
                  <Select
                    label="Rol"
                    options={{
                      worker: roles.worker,
                      supervisor: roles.supervisor,
                      reader: roles.reader,
                    }}
                    value={role}
                    onChange={(v) => setRole(v as Role)}
                  />
                </label>
                <small className="roleHint">{rights[role]}</small>
                <label>
                  Área asignada
                  <input
                    list="scopes"
                    name="area"
                    minLength={2}
                    maxLength={110}
                    autoComplete="off"
                    placeholder="Selecciona o escribe un área"
                    defaultValue={edit === "new" ? "" : (edit.area ?? "")}
                    required
                  />
                </label>
                <datalist id="scopes">
                  {areas.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </>
            )}
            {(key || edit === "new") && (
              <>
                <Secret label="Contraseña temporal" />
                <small>
                  Entrega la clave en privado. El cambio es obligatorio al
                  ingresar.
                </small>
              </>
            )}
            {msg && <p className="error">{msg}</p>}
            <button disabled={busy} className="primary">
              {busy ? "Guardando…" : "Guardar"}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
