# Sumaq IPERC

Aplicativo académico para la Universidad Nacional de Juliaca. Permite registrar peligros, valorar riesgos, asignar controles y conservar el historial de revisión por área. Sistemas Integrados de Gestión, Unidad II. Integrantes M. A. J. A. y T. C. E. R.

[Aplicación web](https://shonales.github.io/sumaq-iperc/) · [APK para Android](https://github.com/shonales/sumaq-iperc/releases/latest/download/Sumaq-IPERC.apk) · [Manual ilustrado](public/Manual-Sumaq-IPERC.pdf) · [Revisión del curso](docs/Plan.md)

## Uso

El acceso a las matrices exige internet y una cuenta concedida por administración. La pantalla de ingreso permite descargar el manual sin credenciales. La primera sesión de una cuenta creada desde Equipo exige cambiar la contraseña temporal. Después de cambiar de rol o área se debe volver a ingresar.

| Perfil | Permisos |
| --- | --- |
| Consulta | Lee y exporta fichas del área asignada. |
| Trabajador | Además registra y edita sus propias fichas en revisión u observadas. |
| Supervisor SST | Puede editar fichas pendientes de su área, aprobar el plan, devolverlo, registrar evidencia de verificación y reabrir fichas. |
| Administrador | Gestiona todas las áreas. Crea cuentas de los otros tres perfiles, cambia sus permisos, restablece claves y suspende o reactiva accesos. |

Cada ficha corresponde a una actividad y un peligro. En Matriz IPERC selecciona el área para abrir su matriz. Desde Nueva evaluación completa identificación, valoración actual, controles y residual. Las fichas aprobadas pasan al Plan de acción. El cierre necesita evidencia escrita y un residual que haya dejado de ser prioritario. El archivo Excel incluye IPERC e Historial. El informe PDF usa A3 horizontal.

## Alcance de los datos

Las doce fichas iniciales de seis áreas se cargan en revisión. Se conserva la referencia de origen. Falta contrastar en campo la consulta al personal, los controles vigentes, las medidas y los plazos. Cada área debe validar la metodología y los datos con los responsables de SST antes de cualquier uso institucional. La aplicación no autoriza trabajos ni certifica inspecciones. No se deben registrar datos médicos ni publicar exportaciones con información personal.

- Química I, II y III emplean índices adaptados de la [R. R. 004-2026-R-UNAJ](https://www.portal.unaj.edu.pe/sites/default/files/Resol-rectorales-2026/ResolucionRectoral-004-2026-R-UNAJ.pdf#page=134).
- El Laboratorio de cómputo toma la evaluación inicial del [anexo 5 de la RCCO 0124-2025](https://portal.unaj.edu.pe/sites/default/files/Res-Consejo-comision-2025/Resolucion_Consejo_CO-0124-2025.pdf). El residual es una propuesta.
- Para [Biblioteca Central](https://portal.unaj.edu.pe/sites/default/files/Res-Consejo-comision-2024/Resolucion_Consejo_CO-0241-2024.pdf#page=7) y [Comedor universitario](https://portal.unaj.edu.pe/index.php/node/11352) se proponen valoraciones del curso sobre actividades de esas áreas.

La escala 5×5 usa probabilidad por severidad, con atención inmediata desde 15 y tres intervalos inferiores propuestos. La tabla A–E sigue un orden inverso. La escala de índices multiplica la suma de cuatro factores por la severidad. Los gráficos mantienen las escalas separadas.

## Arquitectura y pruebas

GitHub Pages aloja la interfaz React con TypeScript y Vite. Android incluye los mismos archivos en un WebView y usa el selector nativo para guardar documentos. Supabase Auth gestiona las sesiones. PostgreSQL aplica permisos de lectura por fila. La función equipo valida las operaciones, el ámbito del usuario y la versión de cada ficha antes de escribir. Las sesiones se mantienen en memoria. La aplicación consulta los cambios cada 30 segundos en primer plano, al recuperar el foco y al pulsar En línea.

Con Node 24, ejecuta desde la raíz del proyecto

```sh
npm ci
npm test
npm run build
node tests/web.mjs
```

La comprobación de navegador usa Google Chrome y admite CHROME_PATH. Las pruebas autenticadas son opcionales y deben ejecutarse en un entorno autorizado. El archivo tests/cloud.ts utiliza una clave de servidor temporal para retirar únicamente los usuarios y registros que crea durante la prueba. No se ejecuta en Pages.

## Instalación independiente

1. Crea un proyecto propio de Supabase. Aplica los archivos de supabase/migrations en orden y despliega la función equipo con verificación JWT. Deshabilita el alta pública de cuentas.
2. Adapta src/config.ts con la URL y clave publicable. Actualiza también la URL en scripts/admin.mjs y el host permitido en android/MainActivity.java.
3. Aprovisiona la primera cuenta con scripts/admin.mjs usando SUMAQ_SERVER_KEY en el entorno privado. El archivo de acceso se genera fuera del proyecto. Cambia la contraseña y custodia la credencial. Las claves de servidor y de firma deben permanecer fuera del repositorio y del cliente.
4. Para cargar las fichas documentales ejecuta `node --import tsx scripts/areas.ts --sql` y revisa el SQL generado antes de aplicarlo a tu base. La referencia única evita duplicados.
5. Para publicar una copia web habilita GitHub Pages con GitHub Actions. Para el APK usa PowerShell, ANDROID_HOME, plataforma 35, Build Tools 36.0.0 y el JDK de Android Studio. Tras compilar la web ejecuta `./android/build.ps1`. Conserva la firma privada de local para futuras actualizaciones con la misma cuenta de Windows.

El APK requiere Android 8 o posterior y un WebView actualizado. Los cambios se guardan en línea. El equipo administrador de la instalación es responsable de respaldos, privacidad de las exportaciones y recuperación de la cuenta inicial.
