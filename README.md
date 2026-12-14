# Sumaq IPERC

Proyecto académico de la Unidad II de Sistemas Integrados de Gestión, contextualizado para la Universidad Nacional de Juliaca. Permite identificar peligros, evaluar riesgos, proponer controles y hacer seguimiento hasta la verificación. Los casos de práctica y la ilustración del campus son ficticios.

[Aplicación web](https://shonales.github.io/sumaq-iperc/) · [APK firmado](https://github.com/shonales/sumaq-iperc/releases/latest/download/Sumaq-IPERC.apk) · [Manual de usuario y administración](public/Manual-Sumaq-IPERC.pdf) · [Plan y revisión del curso](docs/Plan.md)

![Ilustración del campus](public/campus.webp)

## Demostración

1. Abre la web o instala el APK. La demostración local ofrece 12 ejemplos y tres perfiles simulados. Elige **Nueva evaluación** y el ejemplo **Tránsito por escaleras**.
2. Revisa la diferencia entre peligro, evento y consecuencia. En la escala del curso, 3 × 4 da 12. Comprueba la medida propuesta y el riesgo residual estimado de 1 × 4.
3. Envía la ficha. Desde **Modo demo** puedes cambiar de perfil. Un supervisor o administrador aprueba el plan o solicita correcciones. En **Plan de acción** se registra evidencia escrita y se verifica o devuelve el caso.
4. Filtra y exporta desde **Matriz IPERC**. Excel incluye matriz e historial. PDF usa formato A3 horizontal. **Mi cuenta → Restaurar ejemplos** reinicia solo el conjunto local.

## Equipo conectado

**Iniciar sesión** abre el espacio de trabajo. Administración crea los accesos desde **Equipo**. El perfil trabajador solo consulta sus fichas y corrige las que siguen en revisión o están observadas. Supervisión accede a toda la matriz, devuelve, aprueba, verifica y reabre. Administración también cambia roles, suspende cuentas y restablece claves.

La aplicación consulta la base al cambiar el foco, al guardar, al pulsar **En línea** y cada 40 segundos en primer plano. Al recargar o reiniciar hay que volver a iniciar sesión. Los ejemplos no se sincronizan. Se requiere internet para el equipo. No hay cola de escrituras sin conexión.

## Escalas

| Método | Cálculo | Interpretación |
|---|---|---|
| Curso · 5×5 | Probabilidad × severidad de 1 a 5 | Crítico desde 15 según el Taller 03. Bajo 1–4, moderado 5–9 y alto 10–14 son intervalos propuestos para esta práctica. |
| Curso · A–E | Consulta en la tabla de la página 14 | Alto 1–8, medio 9–15, bajo 16–25. Se invierte la dirección del riesgo. |
| UNAJ · Índices | (A + B + C + D) × severidad | Adaptación del formato SST-FT-003. A, B, C y D representan personas expuestas, procedimientos, capacitación y exposición. Las bandas de la R. M. 050-2013-TR se detallan en el manual. |

Los indicadores prioritarios cuentan casos pendientes con riesgo actual alto o crítico, importante o intolerable. Se impide el cierre de esos mismos niveles de riesgo residual. Es una decisión de diseño académico. La estimación no reemplaza la consulta a los trabajadores, la evaluación técnica ni la validación de SST.

## Desarrollo y pruebas

Se utiliza Node 24, React, TypeScript, Vite, Supabase Auth, PostgreSQL, políticas por fila y una Edge Function. La interfaz se incluye dentro del APK para permitir el modo demo local. El contenedor Android usa WebView con recursos locales HTTPS y el selector nativo de documentos.

```sh
npm ci
npm run dev
npm test
npm run build
node tests/web.mjs
```

La prueba del navegador requiere Google Chrome y admite la variable CHROME_PATH. `tests/cloud.ts` es una prueba de integración para un espacio aislado y administrado por quien ejecuta la prueba. Crea cuentas temporales, verifica controles de acceso y retira sus propios registros. No se ejecuta en GitHub Actions ni forma parte de las pruebas locales por defecto.

### Instalación independiente

- Para otra instalación crea un proyecto Supabase de pruebas y aplica la migración de `supabase/migrations`. Despliega `equipo` con verificación JWT activada. Sustituye la URL y clave publicable de `src/config.ts` y el host autorizado de `android/MainActivity.java`. En `scripts/admin.mjs` adapta la URL al nuevo proyecto.
- El script de alta inicial requiere una clave de servidor en la variable temporal SUMAQ_SERVER_KEY. Genera la cuenta inicial y un archivo de acceso privado en el directorio superior. Cámbiala al entrar. No incluyas secretos de servidor en Vite, Android, repositorios ni capturas.
- Las cuentas usan identificadores internos sin correo real. La recuperación de una cuenta de trabajador o supervisor la realiza administración. La cuenta administradora se recupera por el responsable del proyecto en Supabase Auth. Concede acceso solo a usuarios con perfil activo. Las mutaciones usan validación en servidor y control de versión.
- GitHub Actions ejecuta las pruebas de cálculo y publica únicamente `dist` mediante Pages. Configura Pages con GitHub Actions como origen si mantienes una copia.

### Android

Con PowerShell en Windows, configura ANDROID_HOME, plataforma 35, Build Tools 36.0.0 y el JDK de Android Studio. Ejecuta `npm run build` y luego `./android/build.ps1`. El resultado es `build/Sumaq-IPERC.apk`. Para actualizar la misma instalación conserva la firma en `local`, excluida de Git, y usa la misma cuenta de Windows. El instalador requiere Android 8 o posterior y WebView actualizado.

## Alcance

Sistema educativo independiente. El espacio compartido está destinado a probar el curso con datos simulados. Sin validación institucional, firma digital ni adjuntos de evidencia. Antes de un uso real deben definirse la custodia de datos, la segregación por dependencias, la continuidad del servicio, el respaldo y los criterios oficiales de cada área. No publiques datos personales o de salud. Las exportaciones quedan a cargo del usuario.

La [identidad visual](docs/Identidad.md) se creó para este ejercicio. Los materiales originales del curso no se incluyen en el repositorio.
