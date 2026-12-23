import {defineConfig} from 'astro/config'
import tailwind from '@tailwindcss/vite'

const simulation = process.argv.includes('build') && process.env.RG_SIM === '1'
export default defineConfig({
  site: simulation ? 'https://rg-campinas.invalid/' : undefined,
  outDir: simulation ? './.simulacao' : './dist',
  server: {host:'127.0.0.1', port:4377},
  devToolbar: { enabled:false },
  vite: {plugins:[tailwind()]}
})
