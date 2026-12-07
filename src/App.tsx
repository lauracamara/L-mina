import { lazy } from 'react'
import { ModuleContent } from './portal/ui'

const Landing = lazy(() => import('./landing/Landing'))

export default function App({ theme }: { theme: 'light' | 'dark' }) {
  return <ModuleContent><Landing theme={theme} /></ModuleContent>
}
