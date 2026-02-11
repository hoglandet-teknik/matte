import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  // IMPORTANT for GitHub Pages deployment
  // Repository name = matte
  base: "/matte/",

  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
