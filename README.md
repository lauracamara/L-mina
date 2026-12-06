# Lúmina

> **"Da base à aprovação, um passo de cada vez."**

Lúmina é uma plataforma educacional web responsiva voltada a estudantes que se preparam para o ENEM e para concursos públicos.

## Sobre o projeto

Muitos estudantes enfrentam dificuldades para organizar os estudos, identificar lacunas de aprendizagem e compreender conteúdos que dependem de conhecimentos prévios.

A Lúmina pretende oferecer um percurso de aprendizagem progressivo no qual o estudante poderá diagnosticar dificuldades, estudar desde os fundamentos, praticar, receber feedback e acompanhar o próprio desenvolvimento. A plataforma não deverá se limitar a apresentar uma lista de assuntos: o avanço deverá depender da demonstração de domínio do conteúdo.

## Objetivos

- Oferecer preparação para o ENEM e concursos públicos.
- Identificar conhecimentos prévios e lacunas de aprendizagem.
- Ensinar desde os fundamentos até os níveis mais avançados.
- Criar planos de estudos adaptados à realidade do estudante.
- Disponibilizar conteúdos, exercícios, simulados e revisões.
- Acompanhar o desempenho e a evolução.
- Utilizar inteligência artificial como apoio ao ensino e à organização.
- Oferecer uma experiência acessível, intuitiva e responsiva.

## Funcionalidades

### Preparação para o ENEM

A área do ENEM deverá organizar conteúdos por áreas do conhecimento e disciplinas, oferecer trilhas de aprendizagem, diagnósticos, questões, simulados e preparação para redação. Também poderá apresentar acompanhamentos e estimativas de desempenho, sem reproduzir ou prometer resultados oficiais.

### Preparação para concursos

A área de concursos deverá organizar os estudos conforme edital, instituição, cargo, banca examinadora, disciplinas e conteúdos programáticos.

### Trilhas de aprendizagem e nivelamento

A aprendizagem deverá seguir os níveis básico, intermediário, avançado e nível de prova. O estudante deverá avançar quando demonstrar domínio, e os assuntos com dificuldades deverão ser retomados por meio de revisão.

### Biblioteca de conteúdos

A biblioteca deverá reunir aulas escritas, resumos, exemplos resolvidos, mapas mentais, esquemas, videoaulas, flashcards e materiais em PDF, organizados por área, disciplina, assunto e nível.

### Questões e simulados

A plataforma deverá disponibilizar questões por disciplina, assunto e dificuldade, incluindo provas anteriores e questões inéditas revisadas. Também deverá oferecer resoluções comentadas, feedback, caderno de erros e simulados adequados ao ENEM e aos concursos.

### Inteligência artificial

A assistente de estudos deverá apoiar explicações, dúvidas, cronogramas, diagnósticos, revisões e análises de editais e provas anteriores. O provedor definitivo ainda não foi escolhido.

Na primeira versão, o uso da inteligência artificial deverá ser gratuito para estudantes, respeitando limites configuráveis pela administração.

### Laboratório de redação

O laboratório deverá oferecer editor e histórico de redações, feedback por competências do ENEM, sugestões de melhoria, comparação de versões, temas, repertórios socioculturais e estudo de redações. Correções automatizadas deverão ser identificadas como estimativas.

### Cronograma de estudos

O cronograma deverá considerar tempo disponível, disciplinas, dificuldades, domínio, relevância dos conteúdos, proximidade da prova e revisões. Deverá ser adaptado conforme a evolução do estudante.

### Painel de desempenho

O painel deverá apresentar informações como horas de estudo, questões respondidas, acertos, erros, desempenho por disciplina, domínio por assunto, evolução, metas e progresso.

### Gamificação

A plataforma poderá utilizar metas, conquistas, sequência de estudos, pontuação e indicadores de progresso. Os elementos deverão ser moderados e não tornar rankings obrigatórios.

### Acessibilidade

A plataforma deverá priorizar interface intuitiva, responsividade, modo claro e escuro, boa legibilidade, contraste adequado, navegação acessível e recursos de leitura em áudio, legendas e transcrições quando aplicáveis.

## Tecnologias

- **Frontend** — React, TypeScript, Vite e Tailwind CSS.
- **Banco e autenticação** — PostgreSQL 17 e Supabase Auth.
- **Versionamento e testes** — Git e GitHub Actions.
- **Integrações previstas** — Vercel, Supabase Storage e API de IA, com provedor de IA a definir.

## Estrutura do projeto

A estrutura atual do repositório está organizada da seguinte forma:

```text
.
├── docs/
│   ├── PRD.md
│   ├── identidade-visual.md
│   └── arquitetura.md
├── src/
├── supabase/
│   ├── migrations/
│   └── tests/
├── .github/workflows/database-tests.yml
├── AGENTS.md
├── SECURITY-REVIEW.md
├── README.md
└── LICENSE
```

## Documentação

- **[PRD](docs/PRD.md)**: define a visão do produto, seus públicos, módulos, requisitos funcionais e não funcionais, critérios de aceitação, escopo do MVP e pontos pendentes.
- **[Identidade visual](docs/identidade-visual.md)**: estabelece a identidade da marca, paleta, tipografia, componentes, responsividade e diretrizes de acessibilidade.
- **[Arquitetura técnica](docs/arquitetura.md)** registra o banco físico, os contratos de acesso e o desenho dos módulos previstos.
- **[Revisões de segurança](SECURITY-REVIEW.md)** registra os achados históricos, as correções e o alcance das evidências.

## Status do desenvolvimento

O MVP está em implementação. As cinco migrações iniciais definem a base de perfis, catálogo, prática, diagnósticos, trilhas, cronogramas e redações, com 22 tabelas. O frontend e as integrações dos módulos continuam em desenvolvimento. A implantação do banco em produção permanece pendente e nenhuma dessas migrações foi aplicada ao Supabase de produção.

A proprietária informou sucesso nos dois jobs da execução **Testes de banco #6** e indicou `882210c` como último commit publicado. O SHA efetivo da execução deve ser conferido no checkout. As alterações posteriores de integridade do perfil e privacidade editorial, com seus novos casos SQL e HTTP, aguardam uma execução da revisão que as contém.

## Como executar

Para rodar o frontend localmente, use `npm ci` e `npm run dev`. Para validar o banco com Docker apenas no runner hospedado do GitHub, siga o procedimento abaixo.

1. Após versionar a revisão a validar, abra **Actions → Testes de banco → Run workflow** e selecione a branch correspondente.
2. Confirme o SHA exibido na execução. Em `database-tests`, verifique o PostgreSQL 17, as cinco migrações em ordem, a suíte SQL até `ROLLBACK` e os resultados dos cenários de concorrência.
3. Em `api-security-tests`, verifique a inicialização de PostgreSQL, Auth, PostgREST e Kong, a aplicação das cinco migrações, a recarga do esquema, os marcadores das asserções HTTP e a limpeza. Consulte o [registro de segurança](SECURITY-REVIEW.md) para os marcos esperados e as limitações.

## Licença

**Pendente de definição.**
