import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/instrument-sans/index.css'
import '@fontsource-variable/literata/index.css'
import 'katex/dist/katex.min.css'
import './stil.css'
import { baslat } from './lib/depo'
import { Uygulama } from './Uygulama'

baslat()
createRoot(document.getElementById('kok')!).render(<StrictMode><BrowserRouter><Uygulama /></BrowserRouter></StrictMode>)
