import {defineConfig} from 'vite'

// GitHub Pages serves the committed docs folder.
export default defineConfig({ base:'./', build:{ outDir:'docs' } })
