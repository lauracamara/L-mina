import { Component, Suspense, useEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'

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

export function Loading({ message = 'Carregando…' }: { message?: string }) {
  return <div className="ln-loading">
    <Notice>{message}</Notice>
    <div className="ln-skeleton" aria-hidden="true"><span /><span /></div>
  </div>
}

export class ModuleContent extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) return <div>
      <Notice kind="error">Não foi possível abrir o módulo.</Notice>
      <button className="ln-button ln-secondary" onClick={() => location.reload()}>Recarregar página</button>
    </div>
    return <Suspense fallback={<Loading message="Carregando módulo…" />}>{this.props.children}</Suspense>
  }
}

export function ActivityBar({ value, max, label }: { value: number; max: number; label?: string }) {
  const fill = Math.min(1, Math.max(0, value / max))
  return <div className="ln-activity">
    {label && <progress value={value} max={max} aria-label={label} />}
    <div className="ln-activity-track" aria-hidden="true">
      <span className="ln-activity-fill" style={{ '--activity-ratio': fill } as CSSProperties} />
    </div>
  </div>
}

export function Status<T>({ resource, retry, children }: { resource: Load<T>; retry: () => void; children: (data: T) => ReactNode }) {
  if (resource.state === 'loading') return <Loading />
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
