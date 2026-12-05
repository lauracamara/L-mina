# Instruções permanentes do GitHub Copilot — Lúmina

Estas instruções orientam todas as alterações realizadas no projeto Lúmina. Elas complementam a documentação oficial e devem ser seguidas em todas as tarefas de desenvolvimento.

# 1. Contexto do projeto

- O projeto se chama Lúmina.
- É uma plataforma educacional voltada a estudantes que se preparam para o ENEM e para concursos públicos.
- Seu objetivo é ensinar desde a base, identificar dificuldades e lacunas de aprendizagem e acompanhar a evolução do estudante.
- O desenvolvimento deve seguir uma progressão em que o avanço depende da demonstração de domínio, não apenas da conclusão de uma aula.
- A documentação oficial é a referência para todas as decisões técnicas e funcionais do projeto.

# 2. Consulta à documentação

Antes de implementar qualquer funcionalidade, consulte os documentos relacionados à tarefa:

- `docs/PRD.md`: requisitos, módulos, público, escopo do MVP, critérios de aceitação e decisões pendentes.
- `docs/identidade-visual.md`: paleta de cores, tipografia, componentes, responsividade, modos claro e escuro e acessibilidade.
- `docs/arquitetura.md`: tecnologias, organização técnica, banco de dados, serviços, segurança e fluxos da plataforma.
- `README.md`: apresentação geral do projeto, tecnologias planejadas, documentação e status atual.

Respeite integralmente as decisões já documentadas e não contradiga o PRD, a identidade visual ou a arquitetura.

Sugestões técnicas não devem ser tratadas como requisitos definitivos. Qualquer decisão importante que não esteja definida na documentação deve ser marcada como pendente e apresentada ao usuário antes de ser assumida.

# 3. Perfil da equipe

A equipe está começando no desenvolvimento web. Durante o trabalho:

- Prefira soluções simples e compreensíveis.
- Evite complexidade desnecessária.
- Organize o código para facilitar a manutenção.
- Explique resumidamente as alterações realizadas.
- Evite abstrações em excesso.
- Utilize padrões repetíveis antes de introduzir estruturas sofisticadas.
- Escolha soluções que uma equipe iniciante consiga localizar, entender e evoluir.

# 4. Tecnologias

A stack planejada é:

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- Supabase.
- PostgreSQL.

Git, GitHub e Vercel também fazem parte do planejamento para versionamento, colaboração e hospedagem.

Não substitua tecnologias da stack sem autorização explícita.

Não instale dependências ou bibliotecas adicionais sem explicar sua necessidade e obter autorização antes da instalação.

Novas tecnologias só deverão ser propostas após verificar o contexto existente e confirmar que são realmente necessárias.

# 5. Organização do código

- Utilize componentes reutilizáveis quando apropriado.
- Separe responsabilidades entre interface, lógica, serviços e dados.
- Mantenha nomes claros em arquivos, componentes, funções, tipos e variáveis.
- Utilize TypeScript adequadamente, incluindo tipos e interfaces compartilhadas quando forem úteis.
- Evite duplicação de lógica.
- Preserve a organização das pastas proposta pela arquitetura.
- Não crie arquivos ou estruturas desnecessárias.
- Mantenha componentes simples e compreensíveis.
- Extraia lógica compartilhada somente quando houver uma necessidade clara.
- Não reescreva arquivos inteiros sem necessidade.

# 6. Identidade visual

Respeite a identidade visual documentada em `docs/identidade-visual.md`.

A paleta principal é formada por:

- Azul profundo: `#243B53`.
- Azul acinzentado: `#547C91`.
- Verde suave: `#91B7A5`.
- Cinza esverdeado: `#E8EDE9`.
- Branco quente: `#F5F3ED`.
- Dourado suave: `#C8A978`.

Não invente uma nova paleta de cores nem altere a paleta principal sem decisão explícita.

Use Manrope em títulos e elementos de destaque. Use Inter em textos, formulários, botões e conteúdos extensos.

Priorize:

- Interface moderna e organizada.
- Estilo leve e acolhedor.
- Responsividade.
- Boa legibilidade.
- Contraste adequado.
- Estados claros de foco e interação.
- Informação não dependente exclusivamente de cores.
- Consistência entre ENEM e Concursos.
- Compatibilidade com modo claro e escuro.

Evite gradientes exagerados, sombras fortes, excesso de cores, animações excessivas e telas poluídas.

Não crie telas ou componentes além do escopo autorizado.

# 7. Segurança

- Nunca exponha chaves de API no frontend.
- Não coloque credenciais diretamente no código-fonte.
- Utilize variáveis de ambiente para informações sensíveis.
- Proteja operações sensíveis no servidor.
- Utilize Supabase Auth para autenticação planejada.
- Utilize políticas de Row Level Security no banco para proteger dados.
- Respeite a separação entre estudante e administrador.
- Não considere ocultar elementos da interface como proteção suficiente.
- A autorização deve ser aplicada no servidor e no banco de dados.
- Não crie cadastro público de administradores ou professores.
- Valide entradas no frontend e em mecanismos seguros de servidor ou banco.
- Proteja dados pessoais e considere os princípios da LGPD.
- Evite exposição desnecessária de informações.
- Não registre credenciais, segredos ou dados pessoais em arquivos versionados.

# 8. Regras de execução das tarefas

- Trabalhe somente na funcionalidade solicitada.
- Inspecione os arquivos relacionados antes de modificá-los.
- Preserve funcionalidades existentes.
- Não reescreva arquivos inteiros sem necessidade.
- Não exclua arquivos sem autorização.
- Não altere a documentação sem solicitação.
- Não desenvolva funcionalidades extras por iniciativa própria.
- Não invente dados, regras de negócio ou conteúdos educacionais.
- Não afirme que algo foi testado se os testes não foram executados.
- Relate limitações e pendências com clareza.

Ao implementar uma funcionalidade, considere também seus possíveis efeitos em módulos relacionados, mas não amplie o escopo além do solicitado.

# 9. Desenvolvimento gradual

Implemente a plataforma por etapas pequenas e verificáveis.

Para cada tarefa:

1. Entenda o objetivo.
2. Consulte a documentação relacionada.
3. Inspecione o código existente.
4. Planeje as alterações necessárias.
5. Implemente somente o escopo autorizado.
6. Verifique possíveis erros.
7. Apresente os arquivos modificados.
8. Explique o que foi realizado e o que ainda falta.

Antes de assumir uma solução definitiva para uma decisão não documentada, pergunte ao usuário. Não transforme hipóteses em requisitos.

# 10. Qualidade

Priorize:

- Código funcional.
- Responsividade.
- Acessibilidade.
- Segurança.
- Organização.
- Facilidade de manutenção.
- Experiência clara para o estudante.
- Consistência visual.
- Integridade dos dados.
- Alterações pequenas e compreensíveis.

Valide o menor conjunto de alterações necessário para a tarefa. Não prometa resultados que não possam ser confirmados pelos testes ou pela implementação realizada.

# 11. Regra fundamental

A Lúmina deverá ser desenvolvida conforme a documentação oficial do projeto.

- Não transforme sugestões em requisitos definitivos.
- Não implemente várias funcionalidades em uma única etapa sem autorização.
- Não inicie tecnologias ou integrações não planejadas sem explicação e aprovação.
- Preserve o caráter inicial da plataforma simples de compreender, segura, organizada e evolutiva.
- O objetivo é construir uma plataforma funcional, responsiva, acessível e preparada para expansão gradual.
