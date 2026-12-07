import { useEffect, useRef } from 'react'
import { AcademicNotice, academicDemo } from './portal/academic'

const journey = [
  ['Diagnosticar', 'Reconheça o que você já sabe.'],
  ['Planejar', 'Organize o tempo que tem disponível.'],
  ['Aprender', 'Estude o assunto pela base.'],
  ['Praticar', 'Aplique o que estudou em questões.'],
  ['Compreender', 'Use as explicações para entender seus erros.'],
  ['Revisar', 'Retome assuntos no seu ritmo.'],
  ['Evoluir', 'Acompanhe o que melhorou.'],
] as const

export default function App({ theme }: { theme: 'light' | 'dark' }) {
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!main.current || typeof IntersectionObserver !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-revealed', '')
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.12 })
    main.current.querySelectorAll('[data-reveal]').forEach(section => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  return <div className="site-shell" data-theme={theme}>
    <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
    <header className="site-header" id="inicio">
      <div className="page-container site-header-inner">
        <a className="ln-brand" href="#inicio">Lúmina<span>.</span></a>
        <nav aria-label="Navegação principal">
          <a href="#funcionalidades">Recursos</a>
          <a href="#como-funciona">Como funciona</a>
          <a href="#sobre">Sobre</a>
        </nav>
        <a className="ln-button ln-secondary" href="/entrar">Entrar</a>
      </div>
    </header>
    <main id="conteudo" tabIndex={-1} ref={main}>
      <section className="page-container site-hero">
        <div>
          <p className="site-eyebrow">Preparação para ENEM e concursos</p>
          <h1>Saiba o que estudar <em>a seguir.</em></h1>
          <p className="site-lede">Organize sua rotina, pratique com explicações e acompanhe sua evolução. A Lúmina ajuda você a decidir o próximo passo a partir do que já estudou.</p>
          <div className="ln-actions">
            <a className="ln-button" href="/demo">Explorar demonstração <span className="motion-arrow" aria-hidden="true">→</span></a>
            <a className="ln-link-button" href="#como-funciona">Conhecer a jornada</a>
          </div>
          {academicDemo && <AcademicNotice />}
        </div>
        <figure className="site-preview ln-focus-surface">
          <figcaption>Exemplo de uma rotina de estudo</figcaption>
          <div className="site-preview-focus">
            <span>Próximo estudo</span>
            <strong>Praticar porcentagens</strong>
            <p>Resolva uma questão e use a explicação para revisar seu raciocínio.</p>
          </div>
          <dl>
            <div><dt>Revisão</dt><dd>Retomar uma questão do caderno de erros</dd></div>
            <div><dt>Meta semanal</dt><dd>Estudar em cinco dias</dd></div>
          </dl>
        </figure>
      </section>
      <section className="site-band" id="como-funciona">
        <div className="page-container site-section site-columns" data-reveal>
          <div><h2>Sua jornada de estudo</h2><p>Do diagnóstico à revisão, cada atividade ajuda a orientar a próxima.</p></div>
          <ol className="site-journey">{journey.map(([title, description]) =>
            <li key={title}><div><strong>{title}</strong><p>{description}</p></div></li>)}</ol>
        </div>
      </section>
      <section className="page-container site-section" id="funcionalidades" data-reveal>
        <h2>Um lugar para estudar e acompanhar a evolução</h2>
        <div className="site-resources">
          <article><h3>Conteúdo e prática</h3><p>Explore a biblioteca, resolva questões comentadas e pratique com simulados.</p></article>
          <article><h3>Organização e revisão</h3><p>Planeje a semana com o cronograma, siga trilhas e retome questões pelo caderno de erros.</p></article>
          <article><h3>Redação e progresso</h3><p>Escreva, acompanhe suas versões e consulte os indicadores registrados ao longo dos estudos.</p></article>
        </div>
      </section>
      <section className="site-band" id="sobre">
        <div className="page-container site-section site-about" data-reveal>
          <div><h2>Conheça a Lúmina</h2><p>Uma plataforma de preparação para o ENEM e concursos. Você pode explorar as áreas de estudo sem criar uma conta na demonstração.</p></div>
          <a className="ln-button" href="/demo">Abrir demonstração <span className="motion-arrow" aria-hidden="true">→</span></a>
        </div>
      </section>
    </main>
    <footer className="page-container site-footer"><a className="ln-brand" href="#inicio">Lúmina<span>.</span></a><a className="ln-link-button" href="/entrar">Área do estudante</a></footer>
  </div>
}
