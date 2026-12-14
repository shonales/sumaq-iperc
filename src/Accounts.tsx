import { useState } from "react";
import {
  LogOut,
  KeyRound,
  ShieldCheck,
  UserPlus,
  Users,
  RefreshCw,
} from "lucide-react";
import { Modal, Select } from "./ui";
import { roles, type Person } from "./model";
import { db, account, command, members } from "./data";
type Props = {
  user: Person;
  demo: boolean;
  close: () => void;
  change: (p: Person) => void;
  reload: () => Promise<void>;
  logout: () => void;
  reset: () => void;
};
export function Account(props: Props & { login: boolean }) {
  const { user, demo, close, change, reload, logout, reset, login } = props;
  const [err, error] = useState(""),
    [busy, lock] = useState(false),
    [result, success] = useState("");
  return (
    <Modal title={login ? "Iniciar sesión" : "Mi cuenta"} close={close}>
      <div className="body scroll">
        {login ? (
          <>
            <img className="accountLogo" src="./sumaq.png" alt="" />
            <h3>Espacio del equipo</h3>
            <p>
              Usa la cuenta asignada por administración. Los ejemplos de la
              demostración se conservan en este dispositivo.
            </p>
          </>
        ) : (
          <div className="example">
            <div>
              <h3>{user.name}</h3>
              <p>
                {roles[user.role]} · {demo ? "Demostración" : user.username}
              </p>
            </div>
            <ShieldCheck />
          </div>
        )}
        {demo && !login ? (
          <>
            <h3>Probar otro rol</h3>
            <p>
              Estos perfiles solo acceden a los registros de ejemplo de este
              dispositivo.
            </p>
            {members.map((p) => (
              <button className="member" key={p.id} onClick={() => change(p)}>
                <Users />
                {p.name}
                <small>{roles[p.role]}</small>
              </button>
            ))}
            <button className="light" onClick={reset}>
              <RefreshCw />
              Restaurar ejemplos
            </button>
          </>
        ) : (
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              error("");
              success("");
              const f = e.currentTarget,
                v = new FormData(f),
                password = String(v.get("password"));
              lock(true);
              try {
                if (login) {
                  const result = await db.auth.signInWithPassword({
                    email: account(String(v.get("user"))),
                    password,
                  });
                  if (result.error)
                    throw Error(
                      "No se pudo iniciar sesión. Comprueba el usuario, la contraseña y tu conexión.",
                    );
                  try {
                    await reload();
                  } catch (e) {
                    await db.auth.signOut({ scope: "local" });
                    throw e;
                  }
                  close();
                } else {
                  if (password !== v.get("again"))
                    throw Error("Las contraseñas deben coincidir.");
                  const { error } = await db.auth.updateUser({ password });
                  if (error)
                    throw Error(
                      "No se pudo cambiar la clave. Prueba otra contraseña o inicia sesión de nuevo.",
                    );
                  f.reset();
                  success("Contraseña actualizada.");
                }
              } catch (e) {
                error((e as Error).message);
              } finally {
                lock(false);
              }
            }}
          >
            {login ? (
              <label>
                Usuario
                <input
                  name="user"
                  autoComplete="username"
                  required
                  autoCapitalize="none"
                  placeholder="Tu usuario"
                />
              </label>
            ) : (
              <h3>Cambiar contraseña</h3>
            )}
            <label>
              {login ? "Contraseña" : "Nueva contraseña"}
              <input
                name="password"
                type="password"
                required
                minLength={login ? 1 : 12}
                maxLength={64}
                autoComplete={login ? "current-password" : "new-password"}
                placeholder={login ? "Tu contraseña" : "Mínimo 12 caracteres"}
              />
            </label>
            {!login && (
              <label>
                Confirmar contraseña
                <input
                  type="password"
                  name="again"
                  required
                  autoComplete="new-password"
                />
              </label>
            )}
            {err && (
              <p className="error" role="alert">
                {err}
              </p>
            )}
            {result && <p>{result}</p>}
            <button className="primary" disabled={busy}>
              {busy
                ? "Procesando…"
                : login
                  ? "Entrar al equipo"
                  : "Guardar contraseña"}
            </button>
          </form>
        )}
        {!demo && (
          <button className="light" onClick={logout}>
            <LogOut />
            Cerrar sesión
          </button>
        )}
      </div>
    </Modal>
  );
}
export function Team({
  user,
  people,
  demo,
  open,
  reload,
}: {
  user: Person;
  people: Person[];
  demo: boolean;
  open: () => void;
  reload: () => Promise<void>;
}) {
  const [edit, show] = useState<Person | "new" | null>(null),
    [key, setKey] = useState(false),
    [msg, notify] = useState(""),
    [busy, lock] = useState(false);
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
  const admin = user.role === "admin";
  return (
    <>
      <div className="line pageTitle">
        <div>
          <h1>Equipo</h1>
          <p>Personas y permisos de acceso</p>
        </div>
        {demo ? (
          <button className="primary" onClick={open}>
            Probar roles
          </button>
        ) : (
          admin && (
            <button
              className="primary"
              onClick={() => {
                notify("");
                show("new");
              }}
            >
              <UserPlus />
              Nueva cuenta
            </button>
          )
        )}
      </div>
      {demo && (
        <p className="notice">
          Perfiles ficticios. Para administrar usuarios reales, inicia sesión
          como administrador.
        </p>
      )}
      <div className="panel">
        {people.map((p) => (
          <div key={p.id} className="person row wrap">
            <span className="avatar">{p.name[0]}</span>
            <div className="spacer">
              <b>{p.name}</b>
              <small>
                @{p.username} · {roles[p.role]}
                {!p.active ? " · Suspendido" : ""}
              </small>
            </div>
            {admin && !demo && p.role !== "admin" && (
              <>
                <Select
                  label={"Rol de " + p.name}
                  value={p.role}
                  options={{
                    worker: roles.worker,
                    supervisor: roles.supervisor,
                  }}
                  onChange={(role) => {
                    if (
                      confirm(
                        "¿Cambiar el rol de " +
                          p.name +
                          " a " +
                          roles[role as "worker" | "supervisor"] +
                          "?",
                      )
                    )
                      run({
                        id: p.id,
                        action: "access",
                        role,
                        active: p.active,
                      });
                  }}
                />
                <button
                  disabled={busy}
                  onClick={() => {
                    notify("");
                    show(p);
                    setKey(true);
                  }}
                >
                  <KeyRound />
                  Clave
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        (p.active ? "¿Suspender" : "¿Reactivar") +
                          " a " +
                          p.name +
                          "?",
                      )
                    )
                      run({
                        id: p.id,
                        action: "access",
                        role: p.role,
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
      {msg && !edit && <p>{msg}</p>}
      <div className="panel pad">
        <h2>Permisos del equipo</h2>
        <dl>
          <div>
            <dt>Trabajador</dt>
            <dd>
              Registra peligros, consulta sus evaluaciones y corrige las que
              están en revisión u observadas.
            </dd>
          </div>
          <div>
            <dt>Supervisor SST</dt>
            <dd>
              Consulta la matriz completa, revisa planes, verifica controles y
              reabre registros.
            </dd>
          </div>
          <div>
            <dt>Administrador</dt>
            <dd>
              Además de supervisar, gestiona cuentas, contraseñas y
              suspensiones.
            </dd>
          </div>
        </dl>
      </div>
      {edit && (
        <Modal
          title={edit === "new" ? "Nueva cuenta" : "Nueva clave · " + edit.name}
          close={() => {
            show(null);
            notify("");
            setKey(false);
          }}
        >
          <form
            className="body stack"
            onSubmit={(e) => {
              e.preventDefault();
              const form = Object.fromEntries(new FormData(e.currentTarget));
              run(
                edit === "new"
                  ? { action: "create", ...form }
                  : { action: "password", id: edit.id, ...form },
              );
            }}
          >
            {edit === "new" && (
              <>
                <label>
                  Nombre
                  <input name="name" minLength={2} maxLength={80} required />
                </label>
                <label>
                  Usuario
                  <input
                    name="username"
                    required
                    pattern="[a-z0-9._\-]{3,30}"
                    placeholder="Ej. maria.ramos"
                    autoCapitalize="none"
                  />
                </label>
                <label>
                  Rol
                  <select name="role">
                    <option value="worker">Trabajador</option>
                    <option value="supervisor">Supervisor SST</option>
                  </select>
                </label>
              </>
            )}
            <label>
              Contraseña temporal
              <input
                name="password"
                minLength={12}
                maxLength={64}
                autoComplete="new-password"
                type={key ? "text" : "password"}
                placeholder="Mínimo 12 caracteres"
                required
              />
            </label>
            <label className="row">
              <input
                type="checkbox"
                checked={key}
                onChange={() => setKey(!key)}
              />
              Mostrar clave
            </label>
            <small>
              Entrégala por un medio privado. Pide cambiarla desde Mi cuenta.
            </small>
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
