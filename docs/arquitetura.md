# Arquitetura Técnica da Lúmina

Este documento descreve uma proposta inicial para a organização técnica da plataforma educacional Lúmina. As escolhas registradas serão usadas como referência para o desenvolvimento, mas não representam a configuração ou instalação de tecnologias nesta etapa.

O objetivo da arquitetura é manter a aplicação organizada, acessível e responsiva, permitindo a evolução gradual dos módulos previstos no PRD.

# 1. Visão geral da arquitetura

A Lúmina será uma aplicação web responsiva organizada em uma arquitetura em camadas. Essa separação ajuda equipes iniciantes a localizar responsabilidades e evita que toda a lógica seja concentrada em uma única parte do projeto.

As principais camadas serão:

- **Interface do usuário:** responsável pela apresentação das telas, navegação, formulários, modos claro e escuro e adaptação para diferentes tamanhos de tela.
- **Lógica da aplicação:** responsável por coordenar ações do usuário, regras de interface, estados locais e chamadas aos serviços.
- **Serviços e integrações:** responsável pela comunicação organizada com o Supabase e com os serviços externos, como a API de inteligência artificial.
- **Banco de dados:** responsável pelo armazenamento persistente de usuários, perfis, conteúdos, questões, respostas, cronogramas e demais dados da plataforma.
- **Autenticação e autorização:** responsável por verificar quem é o usuário, proteger áreas privadas e controlar quais operações podem ser realizadas.
- **Recursos de inteligência artificial:** responsáveis por receber solicitações didáticas e organizacionais e encaminhá-las ao provedor externo por meio de uma camada segura no servidor.

# 2. Tecnologias previstas

| Tecnologia | Finalidade |
|---|---|
| React | Construção das interfaces |
| TypeScript | Tipagem e organização do código |
| Vite | Ferramenta de desenvolvimento e build |
| Tailwind CSS | Estilização |
| Supabase | Banco de dados, autenticação e armazenamento |
| PostgreSQL | Banco de dados relacional |
| Git e GitHub | Versionamento e colaboração |
| Vercel | Hospedagem da aplicação |
| API de inteligência artificial | Recursos inteligentes da plataforma |

React, TypeScript e Vite formarão a base do frontend. Tailwind CSS poderá ser utilizado para aplicar o estilo definido no documento de identidade visual.

Supabase fornecerá o PostgreSQL, autenticação, armazenamento de arquivos e recursos para execução segura de lógica no servidor.

Git e GitHub serão usados para versionamento e colaboração. A Vercel está prevista como hospedagem da aplicação. O provedor da API de inteligência artificial ainda não foi escolhido.

Nenhuma tecnologia desta seção deverá ser instalada ou configurada neste momento.

# 3. Organização do projeto

Para uma aplicação React com TypeScript, é proposta uma estrutura simples e compreensível:

```text
src/
├── components/
├── pages/
├── layouts/
├── services/
├── hooks/
├── contexts/
├── types/
├── utils/
├── styles/
└── assets/
```

Também deverá existir, em uma etapa posterior de implementação, uma pasta de configurações caso a ferramenta escolhida precise centralizar arquivos específicos.

## 3.1 Responsabilidade das pastas

### `components/`

Conterá componentes reutilizáveis da interface, como botões, campos de formulário, cartões, alertas, menus e indicadores. Componentes semelhantes deverão seguir a identidade visual definida.

### `pages/`

Conterá as páginas correspondentes às áreas da plataforma. Exemplos incluem páginas de diagnóstico, biblioteca, questões, simulados, redação, cronograma e desempenho.

### `layouts/`

Conterá estruturas compartilhadas entre páginas, como cabeçalhos, navegação lateral, áreas do estudante e painel administrativo.

### `services/`

Conterá funções de comunicação com o Supabase, APIs externas e outros serviços. Essa pasta evita chamadas dispersas pela interface e facilita a manutenção.

### `hooks/`

Conterá hooks reutilizáveis relacionados à lógica da aplicação. Um hook deverá ter uma responsabilidade clara e evitar concentrar regras não relacionadas.

### `contexts/`

Conterá contextos utilizados para compartilhar informações necessárias a várias partes da interface. A necessidade de cada contexto deverá ser avaliada sem introduzir complexidade desnecessária.

### `types/`

Conterá tipos e interfaces TypeScript compartilhados pelo projeto. A criação de tipos deverá representar os dados reais usados pela aplicação.

### `utils/`

Conterá funções auxiliares pequenas e reutilizáveis que não pertencem diretamente a uma tela ou serviço.

### `styles/`

Conterá estilos globais e configurações visuais necessárias ao projeto.

### `assets/`

Conterá recursos estáticos da aplicação, como imagens e outros arquivos de interface que sejam incorporados ao projeto.

Esta estrutura não deverá ser criada agora. Ela serve apenas como direção inicial para futuras implementações.

# 4. Arquitetura do frontend

## 4.1 React e componentes reutilizáveis

O frontend deverá ser construído com React e componentes reutilizáveis. Componentes visuais simples deverão ser separados de componentes que coordenam páginas ou fluxos maiores.

Cada componente deverá ter uma responsabilidade clara. Páginas distintas poderão reutilizar componentes para manter consistência visual e comportamental.

## 4.2 TypeScript

TypeScript deverá ser utilizado para tipar dados, propriedades de componentes, respostas de serviços e estruturas compartilhadas. A tipagem deverá ajudar a identificar erros durante o desenvolvimento e melhorar a compreensão do código.

## 4.3 Páginas e layouts

As páginas representarão áreas da plataforma, como ENEM, Concursos, biblioteca, questões, simulados e cronograma.

Layouts compartilhados poderão reunir elementos comuns, como navegação, cabeçalho e estrutura da área do estudante. A estrutura administrativa deverá ser separada da área pública do estudante.

## 4.4 Estados

O gerenciamento de estado deverá começar de forma simples. Informações locais poderão permanecer nos componentes. Dados compartilhados poderão ser organizados por serviços ou contextos quando houver necessidade real.

A estratégia definitiva de gerenciamento de estado permanece pendente.

## 4.5 Rotas

As rotas deverão organizar o acesso às páginas públicas e privadas. Rotas privadas precisarão ser protegidas também no backend e no banco de dados.

Ocultar uma opção no menu não deverá ser considerado controle de acesso suficiente.

## 4.6 Formulários

Os formulários deverão validar informações no frontend para melhorar a experiência e deverão repetir as validações necessárias no servidor ou no banco de dados.

Entradas provenientes do usuário não deverão ser consideradas confiáveis apenas por terem sido validadas na interface.

## 4.7 Responsividade

Os componentes deverão ser adaptados para computadores, tablets e celulares. Menus, cartões, formulários, tabelas e gráficos deverão continuar utilizáveis em telas menores.

## 4.8 Modo claro e escuro

O frontend deverá permitir modo claro e escuro, mantendo contraste adequado e consistência entre os componentes. O estudante poderá escolher sua preferência, cuja implementação específica será definida durante o desenvolvimento.

A adaptação completa da paleta para o modo escuro não está definida neste documento.

## 4.9 Acessibilidade

O frontend deverá considerar estados de foco, hierarquia visual, contraste, identificação clara de ações e áreas de interação adequadas em dispositivos móveis. Informações importantes não deverão depender exclusivamente de cores.

# 5. Backend e serviços

## 5.1 Papel do Supabase

O Supabase será utilizado como base de dados e serviços do backend planejados da plataforma.

### PostgreSQL

O PostgreSQL armazenará os dados relacionais da plataforma. Seu modelo deverá representar disciplinas, assuntos, conteúdos, questões, respostas, diagnósticos, simulados, redações e demais entidades necessárias.

### Supabase Auth

O Supabase Auth será utilizado para cadastro e autenticação dos estudantes. O painel administrativo deverá utilizar autenticação protegida e autorização adequada.

### Supabase Storage

O Supabase Storage poderá armazenar arquivos, como materiais em PDF e outros recursos definidos pelo sistema. O acesso aos arquivos deverá ser controlado e não deverá depender apenas de esconder URLs.

### Row Level Security

Row Level Security, ou RLS, deverá ser utilizada no PostgreSQL para definir quais dados cada usuário autenticado pode visualizar ou modificar.

As políticas de RLS deverão limitar o acesso dos estudantes aos próprios dados e proteger dados e operações administrativas.

### Edge Functions

Edge Functions poderão ser utilizadas quando houver necessidade de executar lógica segura no servidor, como comunicação com serviços externos ou validações que não possam depender do frontend.

Operações sensíveis não deverão depender exclusivamente do frontend. Autenticação, autorização, acesso administrativo e chamadas à API de inteligência artificial precisam ser validadas no servidor ou pelas políticas de segurança do banco.

# 6. Banco de dados

As cinco [migrações iniciais](../supabase/migrations/) definem a base física abaixo para PostgreSQL 17. A contagem abrange objetos da aplicação criados pelas migrações. O esquema `auth` pertence ao Supabase. Os índices implícitos de chaves e restrições e as funções temporárias da suíte SQL ficam fora do inventário.

| Domínio | Tabelas |
|---|---|
| Conta e autorização | `public.profiles`, `public.user_roles` |
| Catálogo curricular | `public.subjects`, `public.topics`, `public.contents` |
| Prática e diagnóstico | `public.questions`, `public.question_options`, `public.question_answer_keys`, `public.question_attempts`, `public.diagnostics`, `private.diagnostic_questions`, `private.diagnostic_answers`, `private.diagnostic_results` |
| Trilhas e cronograma | `public.learning_paths`, `public.learning_path_items`, `public.study_plans`, `public.study_plan_items`, `public.study_sessions` |
| Redações | `public.essays`, `public.essay_versions`, `public.essay_reviews`, `public.essay_competency_feedback` |

O inventário prevê 22 tabelas (19 em `public` e 3 em `private`), 13 funções (8 em `public` e 5 em `private`), 6 gatilhos, 31 políticas RLS, 17 índices explícitos e 3 enums (`study_mode`, `learning_level` e `content_kind`). As 22 tabelas usam `ENABLE` e `FORCE ROW LEVEL SECURITY`. As tabelas privadas de diagnóstico ficam sem políticas de acesso direto aos clientes. As seções seguintes descrevem também entidades conceituais ainda previstas para etapas futuras.

## 6.1 Usuários e perfis

Usuários representam pessoas autenticadas. Perfis podem armazenar informações funcionais associadas ao estudante ou ao usuário administrativo.

Os relacionamentos deverão permitir distinguir estudantes de perfis administrativos sem criar cadastro público de administradores.

A criação de `public.profiles` aceita `id` e `display_name`. O banco define `created_at` com `DEFAULT now()`. O perfil próprio continua legível, e o estudante pode editar `display_name`. A RLS exige que o `id` corresponda à sessão autenticada.

## 6.2 Disciplinas e assuntos

Disciplinas agrupam áreas de estudo. Assuntos representam conteúdos específicos associados a uma disciplina.

Um assunto poderá ser vinculado a áreas como ENEM ou Concursos e poderá estar relacionado a diferentes conteúdos, questões e níveis de aprendizagem.

## 6.3 Conteúdos

Conteúdos representam materiais de estudo, como aulas escritas, resumos, exemplos, mapas mentais, videoaulas, flashcards e PDFs.

Cada conteúdo deverá poder se relacionar a disciplina, assunto e nível.

As tabelas `public.contents` e `public.questions` mantêm `created_by` e `reviewed_by` para auditoria. As políticas preservam a leitura de conteúdos publicados e de questões publicadas de prática pelo estudante. Os clientes devem selecionar explicitamente os campos de catálogo permitidos, inclusive nas representações retornadas por inserções e atualizações. A consulta de linha inteira em SQL, como `SELECT *`, requer acesso aos campos reservados.

A RPC `public.get_catalog_audit(p_kind, p_item_id)` retorna `created_by` e `reviewed_by` do item indicado. `p_kind` aceita `content` ou `question`. A função confere `private.is_admin()` antes de consultar os dados, usa `search_path` vazio e concede execução ao papel `authenticated`. A autorização usa a mesma atribuição administrativa no banco que as políticas do catálogo. A autoria e a revisão continuam registradas pelos gatilhos editoriais.

## 6.4 Níveis de aprendizagem

Os níveis básicos, intermediários, avançados e de nível de prova deverão apoiar a organização das trilhas.

Os critérios exatos de domínio permanecem pendentes e não deverão ser representados como regras definitivas neste documento.

## 6.5 Diagnósticos

Diagnósticos deverão guardar informações sobre a avaliação inicial ou periódica do estudante e as lacunas identificadas.

Os resultados deverão se relacionar ao usuário e aos assuntos avaliados.

No fluxo implementado, o serviço autorizado atribui questões reservadas. O banco valida o estudante, a avaliação e a resposta, impede duplicidade e serializa submissão e conclusão. A prática mantém feedback imediato. Durante o diagnóstico, as RPCs não retornam correção ou gabarito. O resultado permanece no esquema `private` enquanto sua divulgação estiver pendente.

## 6.6 Questões e alternativas

Questões deverão representar perguntas organizadas por disciplina, assunto e nível. Alternativas deverão ser relacionadas às questões correspondentes.

Questões poderão representar provas anteriores ou questões inéditas. Informações de origem deverão ser registradas quando disponíveis.

## 6.7 Respostas dos estudantes

As respostas deverão relacionar o estudante à questão respondida e registrar o resultado necessário ao feedback e ao desempenho.

Esses registros poderão ser usados pelo caderno de erros e pelos indicadores de evolução.

## 6.8 Simulados

Os simulados deverão agrupar questões e relacionar-se à modalidade ENEM ou a informações de concursos.

Os resultados deverão ser associados ao estudante e ao simulado realizado.

## 6.9 Redações

O registro de redações deverá relacionar textos ao estudante e manter o histórico de versões.

Feedback, competências e sugestões deverão ser armazenados conforme as regras futuras de correção forem definidas.

## 6.10 Cronogramas

Cronogramas deverão relacionar estudantes a disciplinas, assuntos, atividades e revisões programadas.

O conteúdo deverá poder ser atualizado conforme o desempenho e as necessidades identificadas.

## 6.11 Registros de estudo

Registros de estudo poderão relacionar o estudante a conteúdos, atividades, horas de estudo e progresso.

Esses dados poderão apoiar o painel de desempenho e a recomendação de revisões.

## 6.12 Concursos, editais, instituições e bancas

Concursos deverão ser organizados por instituição, cargo, banca e edital.

Editais deverão relacionar conteúdos programáticos e disciplinas relevantes. Bancas e instituições deverão ser entidades separadas para permitir reutilização em diferentes concursos.

## 6.13 Conquistas e metas

Conquistas e metas deverão ser relacionadas ao estudante e às atividades concluídas.

As regras detalhadas de pontuação e gamificação permanecem pendentes.

# 7. Autenticação e permissões

## 7.1 Cadastro e login de estudantes

Estudantes deverão realizar cadastro e login por meio do serviço de autenticação.

Dados pessoais deverão ser armazenados e apresentados somente conforme a necessidade da plataforma e das políticas de privacidade.

## 7.2 Proteção das rotas privadas

O frontend deverá proteger a navegação para áreas privadas, mas essa proteção deverá ser complementada por validações no servidor e no banco.

Uma rota não disponível visualmente não impede acesso direto se não existirem mecanismos reais de autorização.

## 7.3 Separação de perfis

Deverá existir separação clara entre:

- Estudante: acesso público após autenticação às áreas de estudo.
- Administração: acesso privado a funções de cadastro e gerenciamento.

Não deverá existir cadastro público de administradores ou professores.

## 7.4 Autorização no servidor

Operações administrativas deverão ser autorizadas no servidor e no banco de dados. A interface administrativa não deverá representar o único mecanismo de proteção.

## 7.5 Políticas RLS

Políticas RLS deverão limitar a leitura e alteração dos dados conforme o usuário autenticado e o perfil autorizado.

As políticas precisarão ser revisadas quando novas entidades ou operações forem criadas.

## 7.6 Dados pessoais

Dados pessoais dos estudantes deverão ser protegidos contra leitura, alteração ou exposição indevida.

# 8. Inteligência artificial

## 8.1 Integração externa

A plataforma deverá se comunicar com um provedor externo de inteligência artificial por API.

O provedor definitivo ainda não foi escolhido e deverá ser registrado como uma decisão pendente.

## 8.2 Camada segura no servidor

As solicitações à API de inteligência artificial deverão ser realizadas por uma camada segura no servidor, como uma Edge Function ou outro recurso equivalente.

O frontend não deverá possuir a chave da API ou enviá-la diretamente ao provedor externo.

## 8.3 Proteção de credenciais

Chaves e credenciais deverão permanecer fora do código público e do repositório. Elas deverão ser configuradas por meio de variáveis de ambiente e mecanismos seguros da hospedagem ou do serviço utilizado.

## 8.4 Consumo e limites

A arquitetura deverá permitir registrar e controlar o consumo da IA.

A administração deverá poder configurar limites de utilização na primeira versão, respeitando o uso gratuito previsto para estudantes. Os limites exatos deverão ser definidos posteriormente.

## 8.5 Tratamento de erros

Falhas de comunicação, limites de uso ou respostas indisponíveis deverão ser tratadas de maneira segura e compreensível.

A aplicação não deverá expor credenciais, detalhes internos ou mensagens técnicas desnecessárias ao estudante.

## 8.6 Integrações funcionais

A IA poderá ser integrada ao cronograma, explicações de conteúdos, respostas a dúvidas, diagnóstico de lacunas e laboratório de redação.

Essas integrações deverão utilizar contextos definidos pela aplicação e respeitar os dados pessoais e as regras de autorização.

# 9. Segurança e privacidade

## 9.1 LGPD

O projeto deverá considerar os princípios da Lei Geral de Proteção de Dados Pessoais, incluindo minimização de dados, uso adequado das informações e definição futura de retenção e exclusão.

## 9.2 Proteção de dados

Dados pessoais deverão ser armazenados com acesso limitado e utilizados apenas para os objetivos da plataforma.

## 9.3 Autenticação segura

A autenticação deverá ser fornecida ou integrada por meio do Supabase Auth, seguindo práticas adequadas de sessão e recuperação de conta.

## 9.4 Autorização

Usuários não deverão conseguir realizar operações fora do próprio perfil ou das permissões administrativas concedidas.

## 9.5 RLS

As políticas RLS deverão proteger dados no nível do banco, especialmente dados pessoais, respostas, redações e registros administrativos.

## 9.6 Validação de entradas

Entradas de formulários, parâmetros de requisições e arquivos deverão ser validados antes do processamento.

## 9.7 Proteção de credenciais

Chaves de API, senhas e outros segredos não deverão ser incluídos no código-fonte ou em arquivos públicos.

## 9.8 Variáveis de ambiente

Configurações sensíveis deverão ser armazenadas em variáveis de ambiente do ambiente de desenvolvimento e produção.

Os nomes e valores das variáveis deverão ser documentados sem registrar seus valores reais no repositório.

## 9.9 Erros

Mensagens técnicas completas não deverão ser exibidas aos usuários. Erros internos deverão ser registrados por uma estratégia segura, cuja configuração definitiva permanece pendente.

## 9.10 Controle de acesso a arquivos

Arquivos armazenados no Supabase Storage deverão possuir regras de acesso compatíveis com a confidencialidade e a finalidade de cada recurso.

# 10. Integrações e serviços externos

## 10.1 Provedor de inteligência artificial

Haverá uma integração com uma API de inteligência artificial para explicações, cronogramas, diagnósticos, análise de editais e redações.

O fornecedor não foi escolhido.

## 10.2 Supabase

Supabase será utilizado como plataforma central para banco PostgreSQL, autenticação, armazenamento e funções no servidor.

## 10.3 Hospedagem

A aplicação será hospedada pela Vercel na configuração prevista. O domínio definitivo ainda não foi escolhido.

## 10.4 Armazenamento e processamento

O Supabase Storage poderá ser utilizado para arquivos da plataforma.

Qualquer serviço adicional de processamento ou armazenamento só deverá ser incluído quando necessário e após uma decisão explícita.

# 11. Fluxo geral de funcionamento

## 11.1 Fluxo do estudante

1. O estudante acessa a plataforma.
2. Realiza cadastro ou login.
3. Escolhe ENEM ou Concursos.
4. Realiza um diagnóstico.
5. Recebe uma trilha de aprendizagem.
6. Acessa os conteúdos recomendados.
7. Resolve questões.
8. Recebe feedback e indicações de revisão.
9. Acompanha o desempenho no painel.
10. Atualiza seu cronograma conforme a evolução.

O avanço deverá depender da demonstração de domínio definida pela plataforma. Concluir uma aula não deverá permitir avanço automático.

## 11.2 Fluxo de uma solicitação à inteligência artificial

1. O estudante solicita uma explicação, cronograma, diagnóstico ou outro recurso de IA.
2. O frontend envia a solicitação para uma rota segura da aplicação.
3. A camada no servidor valida autenticação, autorização e limites de uso.
4. A solicitação é enviada ao provedor externo por meio da API.
5. O provedor processa a mensagem conforme os dados permitidos pela integração.
6. A resposta é recebida pela camada segura.
7. Erros ou limites são tratados antes da resposta chegar ao frontend.
8. O frontend apresenta o conteúdo de forma clara e didática.
9. As informações necessárias ao registro de uso, evolução ou cronograma são persistidas nos locais apropriados.

Chaves de API não deverão ser compartilhadas com o frontend.

# 12. Implantação e versionamento

## 12.1 Desenvolvimento local

O desenvolvimento local deverá ser realizado pelo VS Code ou outro editor utilizado pela equipe.

## 12.2 Git e GitHub

Git deverá ser utilizado para controlar alterações no código. O projeto deverá ser hospedado no GitHub para colaboração e revisão.

As alterações deverão ser feitas em commits claros e em alterações graduais.

## 12.3 Hospedagem pela Vercel

A aplicação React deverá ser preparada para hospedagem pela Vercel. Configurações específicas de implantação não deverão ser executadas nesta etapa.

## 12.4 Variáveis de ambiente

Configurações sensíveis ou específicas de ambiente deverão ser armazenadas em variáveis de ambiente.

Essas variáveis não deverão ser versionadas com seus valores reais em repositórios públicos.

## 12.5 Ambientes

Deverá haver separação entre desenvolvimento e produção quando aplicável. Dados, credenciais e configurações não deverão ser compartilhados desnecessariamente entre ambientes.

O banco permanece sem as migrações iniciais aplicadas em produção. A validação usa ambientes descartáveis dos runners hospedados pelo GitHub, com projetos, credenciais e dados fictícios exclusivos de cada execução. A implantação em produção depende de validação da revisão final e autorização própria. A configuração definitiva dos ambientes e a estratégia de backup permanecem pendentes.

# 13. Boas práticas de desenvolvimento

## 13.1 Código organizado

O projeto deverá ser organizado em módulos pequenos e compreensíveis. Pastas e arquivos deverão representar claramente suas responsabilidades.

## 13.2 Componentes reutilizáveis

Componentes utilizados em várias áreas deverão ser reutilizados. Regras específicas de uma página não deverão ser duplicadas dentro de componentes genéricos.

## 13.3 Nomes claros

Pastas, arquivos, componentes, funções e tipos deverão usar nomes claros em português ou em inglês, conforme um padrão de projeto a ser mantido pela equipe.

## 13.4 Tipagem

TypeScript deverá ser utilizado para reduzir erros e documentar os dados utilizados pelas funcionalidades.

## 13.5 Responsabilidade única

Cada módulo deverá realizar uma responsabilidade principal. Serviços, componentes e regras não deverão ser misturados sem necessidade.

## 13.6 Evitar duplicação

Lógica compartilhada deverá ser extraída para funções, hooks ou serviços apropriados. A solução não deverá introduzir abstrações antes que a necessidade seja clara.

## 13.7 Comentários

Comentários deverão ser usados apenas quando esclarecem uma parte não evidente do código. A estrutura e os nomes deverão comunicar a maior parte da intenção.

## 13.8 Testes

Os testes deverão priorizar funcionalidades essenciais, como autenticação, autorização, trilhas, questões, registros de desempenho e integração segura com IA.

O workflow manual [Testes de banco](../.github/workflows/database-tests.yml) executa dois jobs independentes em Linux com a CLI Supabase 3.5.0 fixada por versão e checksum.

- `database-tests` inicia PostgreSQL 17 descartável, aplica as cinco migrações em ordem pelo socket Unix, executa a suíte SQL com `ON_ERROR_STOP` e `ROLLBACK` e roda os sete cenários de concorrência em sessões independentes. O primeiro cenário tem duas variantes.
- `api-security-tests` inicia PostgreSQL, Auth, PostgREST e Kong em bridge dedicada. As portas publicadas ficam em `127.0.0.1`. Após a verificação de saúde, os testes aplicam as migrações, recarregam o esquema do PostgREST e fazem requisições reais com identidades fictícias. A limpeza é executada ao término dos jobs, inclusive quando uma etapa de teste falha.

A proprietária informou que a execução #6 passou e indicou `882210c` como último commit publicado. Os novos controles de `created_at` e de autoria e revisão aguardam validação da revisão que os inclui. O [README](../README.md#como-executar) descreve o acionamento manual, e a [revisão de segurança](../SECURITY-REVIEW.md) registra as evidências disponíveis.

## 13.9 Controle de versão

Alterações relacionadas deverão ser agrupadas em commits claros. Alterações de documentação, estrutura ou código não deverão ser misturadas sem necessidade.

## 13.10 Alterações graduais

O desenvolvimento deverá avançar em partes pequenas e verificáveis. Novos módulos deverão ser integrados sem quebrar o funcionamento existente.

# 14. Decisões pendentes

As seguintes decisões ainda não estão definidas:

- Provedor de inteligência artificial.
- Bibliotecas adicionais além da stack prevista.
- Estratégia definitiva de gerenciamento de estado.
- Ampliação dos testes para os módulos do MVP que ainda serão integrados.
- Critérios de domínio e nivelamento e política de divulgação dos resultados de diagnósticos.
- Política de retenção e exclusão de dados e permissões de revisão humana de redações.
- Configuração definitiva dos ambientes.
- Domínio da plataforma.
- Política de backup.
- Estratégia de monitoramento.
- Estratégia de registro de erros.

Estas decisões deverão ser tomadas ao longo do desenvolvimento, sem alterar o escopo já definido no PRD.

# 15. Observação final

Esta arquitetura registra a base implementada e o desenho dos módulos que ainda serão desenvolvidos. Ela deverá evoluir conforme a implementação, os testes e as necessidades reais da Lúmina.

As tecnologias e integrações previstas deverão continuar organizadas de forma simples e segura até que novas decisões sejam necessárias. Nenhuma alteração deverá contradizer os requisitos funcionais, a identidade visual ou o modelo de acesso definidos nos documentos existentes.
