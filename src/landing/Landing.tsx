import { useEffect, useRef } from 'react'
import { AcademicNotice, academicDemo } from '../portal/academic'
import './landing.css'

type FeatureIconName =
  | 'diagnosis'
  | 'path'
  | 'spark'
  | 'library'
  | 'writing'
  | 'practice'
  | 'progress'

const features: {
  icon: FeatureIconName
  number: string
  title: string
  description: string
}[] = [
  {
    icon: 'diagnosis',
    number: '01',
    title: 'Diagnóstico de conhecimentos',
    description:
      'Em atividades atribuídas, reconheça conhecimentos prévios e veja os próximos passos de estudo.',
  },
  {
    icon: 'path',
    number: '02',
    title: 'Nivelamento e trilhas',
    description:
      'Organize o estudo em trilhas e acompanhe as evidências de domínio por assunto.',
  },
  {
    icon: 'spark',
    number: '03',
    title: 'Tutor Lúmina',
    description:
      'Apoio em chat para dúvidas de estudo. O piloto de IA é restrito a contas autorizadas.',
  },
  {
    icon: 'library',
    number: '04',
    title: 'Biblioteca de conteúdos',
    description:
      'Materiais organizados por área, disciplina, assunto e nível de aprendizagem.',
  },
  {
    icon: 'writing',
    number: '05',
    title: 'Laboratório de redação',
    description:
      'Escolha temas, escreva, salve rascunhos, consulte versões e envie redações para avaliação.',
  },
  {
    icon: 'practice',
    number: '06',
    title: 'Questões e simulados',
    description:
      'Resolva exercícios com explicações e faça simulados de prática para ENEM ou concursos.',
  },
  {
    icon: 'progress',
    number: '07',
    title: 'Acompanhamento de desempenho',
    description:
      'Visualize estudos, acertos, erros e evolução para reconhecer conquistas e pontos de atenção.',
  },
]

const steps = [
  {
    number: '01',
    title: 'Descubra seu nível',
    description:
      'Um diagnóstico ajuda a identificar conhecimentos prévios e assuntos que precisam de atenção.',
  },
  {
    number: '02',
    title: 'Fortaleça sua base',
    description:
      'Estude os fundamentos e pratique com conteúdos organizados para sua jornada.',
  },
  {
    number: '03',
    title: 'Prepare-se para sua prova',
    description:
      'Direcione os estudos para o ENEM ou para o edital do concurso que você escolheu.',
  },
  {
    number: '04',
    title: 'Acompanhe sua evolução',
    description:
      'Observe seu progresso e retome os assuntos em que ainda precisa avançar.',
  },
]

function FeatureIcon({ name }: { name: FeatureIconName }) {
  const iconContent = {
    diagnosis: (
      <>
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 4 4M8 11l1.8 1.8L13.5 9" />
      </>
    ),
    path: (
      <>
        <path d="M5 5.5h5.5v5.5H5zM13.5 13h5.5v5.5h-5.5z" />
        <path d="M10.5 8.3h2a2 2 0 0 1 2 2V13" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
        <path d="m18.5 15 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
      </>
    ),
    library: (
      <>
        <path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12v16H7a2.5 2.5 0 0 1 0-5h12" />
        <path d="M8 7h7M8 10h6" />
      </>
    ),
    writing: (
      <>
        <path d="M4 20h4l11.5-11.5a2.1 2.1 0 0 0-4-1.5L4 18v2Z" />
        <path d="m13.8 7.2 3 3" />
      </>
    ),
    practice: (
      <>
        <path d="M5 4.5h14v15H5zM8 8h8M8 12h2M8 16h2" />
        <path d="m13 14 1.5 1.5L18 12" />
      </>
    ),
    progress: (
      <>
        <path d="M4 19V5M4 19h17" />
        <path d="m7 15 4-4 3 2 6-7" />
        <path d="M16 6h4v4" />
      </>
    ),
  }[name]

  return (
    <svg
      aria-hidden="true"
      className="feature-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      {iconContent}
    </svg>
  )
}
function PreviewIcon({ kind }: { kind: 'grid' | 'book' | 'chart' }) {
  const iconContent = {
    grid: (
      <>
        <rect x="4" y="4" width="6" height="6" rx="1" />
        <rect x="14" y="4" width="6" height="6" rx="1" />
        <rect x="4" y="14" width="6" height="6" rx="1" />
        <rect x="14" y="14" width="6" height="6" rx="1" />
      </>
    ),
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" />
        <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h7M8 10h7" />
      </>
    ),
    chart: (
      <>
        <path d="M4 19V5M4 19h16" />
        <path d="m7 15 4-4 3 2 5-6" />
      </>
    ),
  }[kind]

  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      {iconContent}
    </svg>
  )
}

function StudyPreview() {
  return (
    <aside
      aria-label="Prévia ilustrativa do painel de estudos, com dados demonstrativos"
      className="preview-wrap"
    >
      <div aria-hidden="true" className="orbit orbit-one" />
      <div aria-hidden="true" className="orbit orbit-two" />
      <div className="preview-window">
        <div className="preview-disclaimer">
          <span className="disclaimer-dot" />
          Prévia ilustrativa · dados demonstrativos
        </div>

        <div className="preview-app">
          <aside aria-hidden="true" className="preview-rail">
            <span className="rail-brand">l.</span>
            <span className="rail-icon rail-icon-active">
              <PreviewIcon kind="grid" />
            </span>
            <span className="rail-icon">
              <PreviewIcon kind="book" />
            </span>
            <span className="rail-icon">
              <PreviewIcon kind="chart" />
            </span>
            <span className="rail-avatar">L</span>
          </aside>

          <div className="preview-content">
            <div className="preview-topbar">
              <span>Visão geral</span>
              <span className="preview-date">EXEMPLO VISUAL</span>
            </div>

            <div className="preview-greeting">
              <div>
                <span className="preview-kicker">SUA JORNADA</span>
                <h2>Um passo de cada vez.</h2>
              </div>
              <span aria-hidden="true" className="preview-sparkle">
                ✦
              </span>
            </div>

            <div className="preview-metrics">
              <div className="metric-card">
                <span className="metric-label">Foco demonstrativo</span>
                <strong>Conhecimentos base</strong>
                <span className="metric-detail">Trilha de exemplo</span>
              </div>
              <div className="metric-card metric-card-progress">
                <span className="metric-label">Progresso ilustrativo</span>
                <strong>68%</strong>
                <div
                  aria-label="Exemplo demonstrativo de progresso: 68 por cento"
                  className="mini-progress"
                  role="img"
                >
                  <span />
                </div>
              </div>
            </div>

            <div className="preview-lower">
              <div className="preview-chart">
                <div className="preview-card-heading">
                  <div>
                    <span className="metric-label">EVOLUÇÃO</span>
                    <strong>Exemplo demonstrativo</strong>
                  </div>
                  <span className="chart-period">7 dias</span>
                </div>
                <div
                  aria-label="Gráfico ilustrativo, sem dados reais"
                  className="chart-bars"
                  role="img"
                >
                  <span style={{ height: '34%' }} />
                  <span style={{ height: '49%' }} />
                  <span style={{ height: '42%' }} />
                  <span style={{ height: '68%' }} />
                  <span style={{ height: '57%' }} />
                  <span style={{ height: '82%' }} />
                  <span style={{ height: '72%' }} />
                </div>
                <div aria-hidden="true" className="chart-days">
                  <span>SEG</span>
                  <span>TER</span>
                  <span>QUA</span>
                  <span>QUI</span>
                  <span>SEX</span>
                  <span>SÁB</span>
                  <span>DOM</span>
                </div>
              </div>

              <div className="preview-next">
                <span className="next-icon">
                  <PreviewIcon kind="book" />
                </span>
                <span className="metric-label">PRÓXIMO PASSO · EXEMPLO</span>
                <strong>Revisar um conteúdo</strong>
                <span className="next-caption">Continue no seu ritmo</span>
                <span aria-hidden="true" className="next-arrow">
                  →
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <span aria-hidden="true" className="preview-caption">
        <span /> Aprendizagem com direção
      </span>
    </aside>
  )
}

export default function Landing({ theme }: { theme: 'light' | 'dark' }) {
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!main.current || typeof IntersectionObserver !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-revealed', '')
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.12 })
    main.current.querySelectorAll('[data-reveal]').forEach(section => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  return (
    <div className="landing-original" id="inicio" data-theme={theme}>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>

      <header className="site-header">
        <div className="header-inner">
          <a aria-label="Lúmina, início" className="wordmark" href="#inicio">
            Lúmina<span aria-hidden="true" className="wordmark-mark" />
          </a>

          <nav aria-label="Navegação principal" className="main-nav">
            <a aria-current="page" href="#inicio">
              Início
            </a>
            <a href="#funcionalidades">Funcionalidades</a>
            <a href="#como-funciona">Como funciona</a>
            <a href="#sobre">Sobre</a>
          </nav>

          <a className="header-link" href="/entrar">
            Área do estudante <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>

      <main id="conteudo" tabIndex={-1} ref={main}>
        <section aria-labelledby="hero-title" className="hero-section">
          <div className="hero-glow" />
          <div className="hero-layout page-container">
            <div className="hero-copy">
              <p className="eyebrow">
                <span aria-hidden="true" className="eyebrow-dot" />
                ENEM <span className="eyebrow-divider">/</span> CONCURSOS
              </p>
              <h1 id="hero-title">
                Evoluir nos estudos
                <span> começa pela base.</span>
              </h1>
              <p className="hero-description">
                Uma jornada de aprendizagem para entender o que você já sabe,
                fortalecer o que falta e chegar mais preparado à sua prova.
              </p>

              {academicDemo && <AcademicNotice />}
              <div className="hero-actions">
                <a className="button button-primary" href="/demo">
                  Explorar demonstração
                  <span aria-hidden="true" className="button-arrow">
                    →
                  </span>
                </a>
                <a className="button button-secondary" href="#como-funciona">
                  Como funciona
                </a>
              </div>

              <p className="hero-slogan">
                Da base à aprovação, um passo de cada vez.
              </p>
            </div>

            <StudyPreview />
          </div>

          <div aria-hidden="true" className="hero-bottom">
            <span>Aprendizagem progressiva</span>
            <i />
            <span>Orientação para seus objetivos</span>
            <i />
            <span>ENEM e concursos</span>
          </div>
        </section>

        <section
          aria-labelledby="features-title"
          className="features-section section-space"
          id="funcionalidades"
        >
          <div className="page-container">
            <div className="section-heading" data-reveal>
              <p className="section-eyebrow">UMA JORNADA MAIS CLARA</p>
              <h2 id="features-title">
                Tudo começa por entender
                <span> o seu próximo passo.</span>
              </h2>
              <p>
                A proposta da Lúmina conecta diagnóstico, conteúdo e prática
                para que cada etapa dos estudos tenha um propósito.
              </p>
            </div>

            <div className="features-grid" data-reveal>
              {features.map((feature) => (
                <article className="feature-card" key={feature.number}>
                  <div className="feature-card-top">
                    <span className="feature-icon-wrap">
                      <FeatureIcon name={feature.icon} />
                    </span>
                    <span className="feature-number">{feature.number}</span>
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                  <span aria-hidden="true" className="feature-line" />
                </article>
              ))}
            </div>
            <p className="section-footnote">
              Explore o catálogo fictício sem login. Na demonstração pública, o Tutor abre com a IA desativada.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="steps-title"
          className="steps-section section-space"
          id="como-funciona"
        >
          <div className="page-container steps-layout">
            <div className="steps-intro">
              <p className="section-eyebrow">COMO FUNCIONA</p>
              <h2 id="steps-title">
                Um caminho feito
                <span> de etapas possíveis.</span>
              </h2>
              <p>
                Estudar fica mais leve quando você sabe onde está e pode
                avançar com clareza, no seu próprio ritmo.
              </p>
              <a className="text-link" href="#sobre">
                Conheça a visão da Lúmina <span aria-hidden="true">→</span>
              </a>
            </div>

            <ol className="steps-list" data-reveal>
              {steps.map((step) => (
                <li className="step-item" key={step.number}>
                  <span aria-hidden="true" className="step-number">
                    {step.number}
                  </span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                  <span aria-hidden="true" className="step-chevron">
                    ↗
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          aria-labelledby="closing-title"
          className="closing-section"
          id="sobre"
        >
          <div aria-hidden="true" className="closing-orb closing-orb-one" />
          <div aria-hidden="true" className="closing-orb closing-orb-two" />
          <div className="closing-content" data-reveal>
            <p className="closing-eyebrow">SEU PRÓXIMO PASSO COMEÇA AQUI</p>
            <h2 id="closing-title">
              Cada conquista começa
              <span> com uma base bem construída.</span>
            </h2>
            <p>
              A Lúmina ajuda você a estudar com
              direção, acolhimento e evolução progressiva.
            </p>
            <a className="button button-light" href="/demo">
              Explorar demonstração
              <span aria-hidden="true" className="button-arrow">
                →
              </span>
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner page-container">
          <a aria-label="Lúmina, voltar ao início" className="wordmark" href="#inicio">
            Lúmina<span aria-hidden="true" className="wordmark-mark" />
          </a>
          <p>Da base à aprovação, um passo de cada vez.</p>
          <nav aria-label="Navegação do rodapé" className="footer-nav">
            <a href="#funcionalidades">Funcionalidades</a>
            <a href="#como-funciona">Como funciona</a>
            <a href="#inicio">Voltar ao início ↑</a>
          </nav>
          <span className="footer-status">{academicDemo ? 'Demonstração acadêmica' : 'Projeto em desenvolvimento'}</span>
        </div>
      </footer>
    </div>
  )
}
