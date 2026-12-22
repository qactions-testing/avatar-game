import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { material } from './herramientas/material_vite.ts';
// «privado» incluye /marcas y sale a otra carpeta; todo lo demás es la versión pública
export default defineConfig(({ mode }) => ({ plugins: [react(), material(mode)], build: { chunkSizeWarningLimit: 900, outDir: process.env.SALIDA || (mode === 'privado' ? 'dist-privado' : 'dist'), emptyOutDir: true } }));
