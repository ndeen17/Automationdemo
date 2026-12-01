import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds to one self-contained dist/index.html that opens offline by double-click.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
});
