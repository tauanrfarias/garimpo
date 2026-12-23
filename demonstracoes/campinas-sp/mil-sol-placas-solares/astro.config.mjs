import {defineConfig} from 'astro/config'
import tailwind from '@tailwindcss/vite'
export default defineConfig({build:{inlineStylesheets:'always'},vite:{plugins:[tailwind()]}})
