import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      ws: process.env.DISABLE_HMR === 'true' ? (false as const) : undefined,
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'vendor-react', test: /node_modules\/(react|react-dom|scheduler)\//, priority: 30 },
              { name: 'vendor-firebase', test: /node_modules\/(@firebase|firebase)\//, priority: 25 },
              { name: 'vendor-jspdf', test: /node_modules\/(jspdf|fflate|canvg)\//, priority: 22 },
              { name: 'vendor-html2canvas', test: /node_modules\/html2canvas\//, priority: 22 },
              { name: 'vendor-dompurify', test: /node_modules\/dompurify\//, priority: 22 },
              { name: 'vendor-xlsx', test: /node_modules\/(xlsx|codepage|adler-32|crc-32|cfb|ssf|wmf|word|frac)\//, priority: 20 },
              { name: 'vendor-mammoth', test: /node_modules\/(mammoth|jszip|xmlbuilder|lop|bluebird|dingbat-to-unicode)\//, priority: 20 },
              { name: 'vendor-ui', test: /node_modules\/(lucide-react|motion|framer-motion|canvas-confetti)\//, priority: 15 },
              { name: 'quiz-data-default', test: /src\/data\/defaultBankSoal\.ts/, priority: 10 },
              { name: 'quiz-data-user', test: /src\/data\/userCreatedQuizzes\.ts/, priority: 10 },
            ],
          },
        },
      },
    },
  };
});
