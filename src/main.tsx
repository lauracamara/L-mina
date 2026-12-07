import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Lumina } from './portal/Lumina'
import './index.css'
import './motion.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Lumina />
  </StrictMode>,
)
