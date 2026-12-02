import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Relative asset paths so the same build works at a domain root or in a sub-folder like /amatya/
  base: "./",
  plugins: [react()],
  server: { port: 5173 },
});
