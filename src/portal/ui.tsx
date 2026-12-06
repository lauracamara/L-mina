import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

export type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T }

export function useResource<T>(load: () => PromiseLike<T>) {
  const [revision, setRevision] = useState(0)
  const [resource, setResource] = useState<Load<T>>({ state: 'loading' })
  useEffect(() => {
    let current = true
    Promise.resolve().then(load).then(
      data => { if (current) setResource({ state: 'ready', data }) },
      () => { if (current) setResource({ state: 'error' }) },
    )
    return () => { current = false }
  }, [load, revision])
  return { resource, refresh: () => { setResource({ state: 'loading' }); setRevision(value => value + 1) } }
}

export function Notice({ children, kind = 'info' }: { children: ReactNode; kind?: 'info' | 'success' | 'error' }) {
  return <p className={`ln-notice ln-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</p>
}

export function Status<T>({ resource, retry, children }: { resource: Load<T>; retry: () => void; children: (data: T) => ReactNode }) {
  if (resource.state === 'loading') return <Notice>Carregando…</Notice>
  if (resource.state === 'error') return <div><Notice kind="error">Não foi possível carregar os dados.</Notice>
    <button className="ln-button ln-secondary" onClick={retry}>Tentar novamente</button></div>
  return children(resource.data)
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <section className="ln-card ln-empty"><h2>{title}</h2><p>{children}</p></section>
}

export function Heading({ title, children }: { title: string; children: ReactNode }) {
  return <header className="ln-page-heading"><h1>{title}</h1><p>{children}</p></header>
}

export function useAction(after?: () => void) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true); setError(false)
    try { await action(); after?.() } catch { setError(true) } finally { setBusy(false) }
  }
  return { run, busy, error }
}
