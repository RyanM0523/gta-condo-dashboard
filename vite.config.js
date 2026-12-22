import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// viteSingleFile puts the built site in one HTML file, so dist/index.html opens with a double-click.
export default defineConfig({ plugins: [react(), viteSingleFile()] });
