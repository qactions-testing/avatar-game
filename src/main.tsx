import { createRoot } from 'react-dom/client';
import { App } from './interfaz/App.tsx';
import { autoguardar } from './nucleo/juego.ts';
import '@fontsource-variable/fredoka';
import './estilos.css';
autoguardar();
createRoot(document.getElementById('root')!).render(<App />);
