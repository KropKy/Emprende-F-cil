import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" permite publicar igual en Vercel, Netlify o GitHub Pages (subcarpeta /repositorio/).
export default defineConfig({
  base: "./",
  plugins: [react()],
});
