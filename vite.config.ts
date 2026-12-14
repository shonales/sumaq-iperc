import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  base: "./",
  plugins: [react()],
  // Evita que aapt2 en Windows guarde rutas anidadas con separadores incompatibles.
  build: { target: "es2020", assetsDir: "" },
});
