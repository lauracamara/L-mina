# Lúmina

> **"Da base à aprovação, um passo de cada vez."**

## Acesse a Lúmina

| Acesso | Disponibilidade |
| --- | --- |
| [![Site oficial](https://img.shields.io/badge/Site%20oficial-243B53?style=for-the-badge)](https://lumina-zeta-blush.vercel.app/) | Página inicial da Lúmina. |
| [![Demonstração acadêmica sem login](https://img.shields.io/badge/Demonstra%C3%A7%C3%A3o%20acad%C3%AAmica-31595B?style=for-the-badge)](https://lumina-zeta-blush.vercel.app/demo) | Acesso sem login, com dados fictícios. |
| [![Tutor Lúmina](https://img.shields.io/badge/Tutor%20L%C3%BAmina-547C91?style=for-the-badge)](https://lumina-m8czo17xr-lauasc08-1223.vercel.app/entrar) | Demonstração temporária com IA real em ambiente protegido, restrito à conta autorizada. |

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

O MVP está em implementação. As cinco migrações iniciais definem a base de perfis, catálogo, prática, diagnósticos, trilhas, cronogramas e redações, com 22 tabelas. A implantação do banco em produção permanece suspensa.

A execução **Testes de banco #7**, no commit `f383e2e`, aprovou as cinco migrações iniciais em PostgreSQL 17.12 descartável. Essas cinco migrações também foram aplicadas e verificadas no Lumina Staging. Consulte a [matriz do PRD](docs/implementacao.md) para distinguir o que foi validado do que ainda depende de configuração ou aprovação.

## Como executar

Para rodar o frontend localmente, use `npm ci` e `npm run dev`. A landing page está em `/`, a área do estudante em `/app` e a demonstração em `/demo`. A demonstração usa dados fictícios e salva registros no navegador. Inclui biblioteca, questões com feedback, simulado, cronograma, progresso, caderno de erros, diagnóstico ilustrativo, comparação de versões de redação e fluxo editorial de aulas e editais fictícios.

O painel sugere retomar uma questão cuja última tentativa foi incorreta ou praticar uma questão nova. O caderno abre diretamente a questão e retira a pendência após um acerto. Constância e marcos refletem as atividades registradas. As sugestões e os marcos funcionam enquanto os critérios de domínio e avanço de nível do PRD permanecem em definição.

Para verificar as regras locais de aprendizagem e o contrato da futura assistente, execute `node --test tests/*.test.mjs` com Node.js 22.18 ou posterior.

### Conectar o frontend ao Staging

Após aplicar e validar as migrações no **Lumina Staging**, configure `.env.staging.local` com as três variáveis abaixo e use `npm run dev -- --mode staging`. A aplicação aceita somente a URL do Staging e uma chave pública `publishable` (ou a chave legada `anon` desse mesmo projeto).

```dotenv
VITE_STAGING_READY=true
VITE_STAGING_URL=https://fnoiajqlydqqdxjesnzq.supabase.co
VITE_STAGING_PUBLISHABLE_KEY=
```

Reinicie o Vite. No painel Auth do Staging, configure os redirecionamentos de confirmação e recuperação para `/app` e `/nova-senha` nos endereços autorizados. Abra o link de confirmação ou recuperação no mesmo navegador que iniciou a solicitação, pois o fluxo PKCE depende dessa sessão.

A área autenticada usa as tabelas e RPCs do Staging para perfil, prática, trilhas, cronograma e redações. O formulário de perfil e o seletor de modalidade salvam as preferências na conta. As duas migrações incrementais foram aplicadas no Staging após os testes SQL e HTTP. A primeira carga fictícia foi publicada pela conta administrativa de teste. A [matriz do PRD](docs/implementacao.md) descreve os testes conectados e as validações pendentes.

O piloto de IA tem GroqCloud aprovado como provedor. A ativação depende de autorização e da configuração secreta de Preview. O endpoint valida sessão, conta na lista do piloto, autoria da versão e cota persistente. O laboratório distingue avaliações humanas, estimativas automatizadas registradas e sugestões do tutor. Consulte o [roteiro do piloto](docs/piloto-ia.md).

### Validação do banco

O Docker é usado apenas no runner hospedado do GitHub para este workflow.

1. Após versionar a revisão a validar, abra **Actions → Testes de banco → Run workflow** e selecione a branch correspondente.
2. Confirme o SHA exibido na execução. Em `database-tests`, verifique o PostgreSQL 17, a lista de migrações em ordem, as suítes SQL até `ROLLBACK` e os resultados dos cenários de concorrência.
3. Em `api-security-tests`, verifique a inicialização de PostgreSQL, Auth, PostgREST e Kong, a aplicação das migrações, a recarga do esquema, os marcadores das asserções HTTP e a limpeza. Consulte o [registro de segurança](SECURITY-REVIEW.md) para os marcos esperados e as limitações.

### Preparação para Vercel

Use o preset Vite no ambiente **Preview** da Vercel. O comando `npm run build` gera `dist`. O `vercel.json` encaminha as rotas do estudante, da demonstração e da autenticação para a aplicação. A função `/api/study-assistant` tem rota própria e permanece desativada até o piloto autorizado.

Em Preview, configure `VITE_STAGING_URL=https://fnoiajqlydqqdxjesnzq.supabase.co`, `VITE_STAGING_PUBLISHABLE_KEY` com a chave pública desse projeto e `VITE_STAGING_READY=true`. Cadastre as URLs completas `/app` e `/nova-senha` do domínio de Preview aprovado na lista de redirecionamento do Auth do Staging, mediante autorização. Para testar a entrega de e-mail, use uma caixa de teste com recebimento e abra o link no mesmo navegador que iniciou a solicitação. Preserve contas e senhas de teste fora da configuração publicada.

A versão acadêmica vem ativada por padrão. O aviso orienta o uso de dados fictícios, e o cadastro público precisa permanecer fechado também no Supabase Auth do Staging. O lançamento futuro pode desativar o modo acadêmico com `VITE_ACADEMIC_DEMO=false` e reabrir o cadastro no Auth mediante aprovação.

A [demonstração pública](https://lumina-zeta-blush.vercel.app/demo) abre sem conta e usa um catálogo fictício próprio. A equipe pode apresentar a parte conectada ao Staging com as contas de teste já existentes. O lote introdutório v3 foi publicado no Staging com 11 aulas, 11 questões de prática e 4 temas. Consulte o [roteiro de apresentação e a matriz](docs/implementacao.md#primeira-apresentação-conectada).

A versão acadêmica de 07/12/2026 foi publicada no [domínio oficial](https://lumina-zeta-blush.vercel.app/) pelo commit `5fe4e08730e6cddbe1c9c07cf1d125cc8a7da94d`, da branch `preview-lumina`. A página inicial recupera a composição original e oferece acesso direto à demonstração. O portal usa o design refinado de `3c4a8c9`.

O projeto `lumina` na Vercel recebe publicações manuais pela CLI a partir do SHA aprovado. A demonstração usa o Lumina Staging, modo acadêmico ativo, cadastro público fechado e as flags `LUMINA_AI_ENABLED=false` e `VITE_STAGING_AI_READY=false`. Prepare a revisão em um deployment de produção sem atribuição automática de domínio. Confira o SHA e o ambiente antes de promover ao domínio oficial, mediante autorização. [Publicação na Vercel](https://vercel.com/docs/cli/deploy#skip-domain) · [Roteiro do piloto](docs/piloto-ia.md)

## Licença

**Pendente de definição.**
