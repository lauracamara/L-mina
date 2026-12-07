import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { AcademicNotice, academicDemo } from './academic'
import { Loading, Notice } from './ui'

export type AuthPage = 'entrar' | 'cadastro' | 'recuperar' | 'nova-senha'

const titles: Record<AuthPage, string> = {
  entrar: 'Entre na sua conta', cadastro: 'Crie sua conta', recuperar: 'Recupere sua senha', 'nova-senha': 'Defina uma nova senha',
}
const actions: Record<AuthPage, string> = {
  entrar: 'Entrar', cadastro: 'Criar conta', recuperar: 'Enviar link', 'nova-senha': 'Salvar nova senha',
}

export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [pending, setPending] = useState(Boolean(supabase))
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, value) => {
      setSession(value)
      setPending(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return { session, pending }
}

export function AuthScreen({ page, session, pending, go, theme }: {
  page: AuthPage; session: Session | null; pending: boolean; go: (path: string, replace?: boolean) => void; theme: 'light' | 'dark'
}) {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const signupClosed = academicDemo && page === 'cadastro'
  useEffect(() => {
    if (session && (page === 'entrar' || page === 'cadastro')) go('/app', true)
  }, [session, page, go])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy || signupClosed) return
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    if (page === 'nova-senha' && password !== form.get('confirmation')) {
      setError('As senhas precisam ser iguais.')
      return
    }
    setBusy(true); setError(''); setMessage('')
    try {
      switch (page) {
        case 'entrar': {
          const result = await supabase.auth.signInWithPassword({ email, password })
          if (result.error) setError('O acesso não foi confirmado. Confira seus dados ou recupere a senha.')
          else go('/app', true)
          break
        }
        case 'cadastro': {
          const { data, error: signUpError } = await supabase.auth.signUp({ email, password,
            options: { emailRedirectTo: `${location.origin}/app` } })
          if (signUpError) setError('Não foi possível cadastrar a conta. Confira os dados e tente novamente.')
          else if (data.session) go('/app', true)
          else setMessage('Confira sua caixa de entrada e siga as instruções para acessar a conta.')
          break
        }
        case 'recuperar': {
          const result = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/nova-senha` })
          if (result.error) setError('Não foi possível solicitar a recuperação agora. Tente novamente.')
          else setMessage('Se houver uma conta para esse endereço, você receberá as instruções por e-mail.')
          break
        }
        case 'nova-senha': {
          const result = await supabase.auth.updateUser({ password })
          if (result.error) setError('Não foi possível atualizar a senha. Solicite um novo link e tente novamente.')
          else setMessage('Senha atualizada. Você já pode continuar para sua área de estudos.')
          break
        }
      }
    } catch {
      setError('O serviço de autenticação está temporariamente indisponível.')
    } finally { setBusy(false) }
  }

  return <main className="ln-auth" data-theme={theme}>
    <div className="ln-auth-intro ln-focus-surface">
      <a className="ln-brand" href="/">Lúmina<span>.</span></a>
      <p className="ln-auth-caption">Da base à aprovação, um passo de cada vez.</p>
    </div>
    <section className="ln-auth-panel" aria-labelledby="auth-title">
      <h1 id="auth-title">{signupClosed ? 'Cadastro indisponível' : titles[page]}</h1>
      {academicDemo && <AcademicNotice />}
      {signupClosed ? <>
        <p>O acesso com login usa contas de teste fornecidas pela equipe.</p>
        <a className="ln-button ln-secondary" href="/demo">Explorar sem conta</a>
      </> : pending ? <Loading message="Verificando sua sessão…" /> : !supabase ? <>
        <Notice>O acesso com conta depende da ativação do ambiente Staging.</Notice>
        <a className="ln-button" href="/demo">Explorar demonstração</a>
      </> : page === 'nova-senha' && !session ? <Notice kind="error">Abra o link de recuperação recebido por e-mail ou solicite um novo.</Notice> :
        <form className="ln-form" onSubmit={submit}>
          {page !== 'nova-senha' && <label>{academicDemo ? 'E-mail da conta de teste' : 'E-mail'}
            <input type="email" name="email" autoComplete={academicDemo ? 'off' : 'email'} required />
          </label>}
          {page !== 'recuperar' && <label>{page === 'nova-senha' ? 'Nova senha' : 'Senha'}
            <input type="password" name="password" autoComplete={page === 'entrar' ? 'current-password' : 'new-password'}
              minLength={page === 'entrar' ? undefined : 8} required /></label>}
          {page === 'nova-senha' && <label>Confirme a nova senha<input name="confirmation" type="password" autoComplete="new-password" minLength={8} required /></label>}
          <button className="ln-button" disabled={busy}>{busy ? 'Aguarde…' : actions[page]}</button>
        </form>}
      {error && <Notice kind="error">{error}</Notice>}
      {message && <Notice kind="success">{message}</Notice>}
      {page === 'nova-senha' && session && message && <a className="ln-button ln-secondary" href="/app">Ir para meus estudos</a>}
      <div className="ln-auth-links">
        {page === 'entrar' ? <>
          {academicDemo ? <a href="/demo">Explorar sem conta</a> : <a href="/cadastro">Criar conta</a>}
          <a href="/recuperar">Esqueci minha senha</a>
        </> : <a href="/entrar">Voltar para o login</a>}
        {page === 'nova-senha' && <a href="/recuperar">Solicitar novo link</a>}
      </div>
    </section>
  </main>
}
