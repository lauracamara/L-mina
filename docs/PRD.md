# Lúmina

## Documento de Requisitos do Produto (PRD)

**Nome do projeto:** Lúmina  
**Slogan provisório:** "Da base à aprovação, um passo de cada vez."  
**Tipo:** Plataforma educacional web responsiva  
**Públicos-alvo:** Estudantes que se preparam para o ENEM e para concursos públicos

---

# 1. Capa e identificação

## 1.1 Identificação do projeto

- **Nome:** Lúmina
- **Slogan provisório:** "Da base à aprovação, um passo de cada vez."
- **Tipo:** Plataforma educacional web responsiva.
- **Público-alvo:** estudantes que se preparam para o ENEM e para concursos públicos.
- **Objetivo principal:** oferecer uma plataforma de estudos que identifique as dificuldades do estudante, ensine os conteúdos desde a base e acompanhe sua evolução até que demonstre domínio dos assuntos.

## 1.2 Natureza deste documento

Este documento descreve o escopo inicial da plataforma Lúmina, seus objetivos, módulos, requisitos funcionais e não funcionais, critérios de aceitação e pontos ainda pendentes de definição. Ele deverá servir como referência para planejar o desenvolvimento sem antecipar decisões técnicas ou funcionalidades não solicitadas.

# 2. Visão geral

A Lúmina será uma plataforma educacional voltada à preparação para o ENEM e para concursos públicos. Sua proposta é oferecer um percurso de aprendizagem progressivo em que o estudante possa identificar lacunas de conhecimento, estudar conteúdos desde os fundamentos, praticar por meio de questões e simulados, receber feedback e acompanhar sua evolução.

A plataforma terá duas áreas principais:

1. ENEM.
2. Concursos públicos.

Cada área deverá disponibilizar conteúdos, trilhas, exercícios e ferramentas adequadas ao seu objetivo. O estudante deverá avançar na trilha apenas após demonstrar domínio do conteúdo, e não apenas por concluir uma aula.

# 3. Problema e justificativa

## 3.1 Problema

Muitos estudantes encontram dificuldades para:

- Organizar os estudos.
- Identificar lacunas de aprendizagem.
- Reconhecer conteúdos que exigem conhecimentos prévios.
- Definir prioridades de estudo.
- Acompanhar o próprio desempenho.
- Retomar assuntos nos quais ainda apresentam dificuldade.

## 3.2 Justificativa

A Lúmina pretende superar essas dificuldades por meio de uma experiência integrada de diagnóstico, ensino, prática, revisão e acompanhamento. O estudante não deverá receber apenas uma lista de assuntos: ele deverá aprender os fundamentos, resolver exercícios adequados ao seu nível, receber explicações e feedback e acompanhar a evolução ao longo do tempo.

# 4. Objetivos

- Oferecer preparação para o ENEM e concursos públicos.
- Identificar conhecimentos prévios e lacunas de aprendizagem.
- Ensinar desde os fundamentos até os níveis mais avançados.
- Criar planos de estudos adaptados à realidade do estudante.
- Disponibilizar conteúdos, exercícios, simulados e revisões.
- Acompanhar o desempenho e a evolução.
- Utilizar inteligência artificial como apoio ao ensino e à organização.
- Oferecer uma experiência acessível, intuitiva e responsiva.

# 5. Público-alvo e perfis de acesso

## 5.1 Estudantes

Os estudantes serão usuários do acesso público. Cada estudante poderá:

- Criar uma conta.
- Escolher entre ENEM e Concursos.
- Realizar diagnósticos.
- Acessar conteúdos e trilhas de aprendizagem.
- Resolver exercícios e simulados.
- Utilizar ferramentas de inteligência artificial.
- Acompanhar o desempenho.
- Organizar seus estudos.

## 5.2 Administração

A plataforma terá um painel administrativo privado para gerenciamento do sistema. O painel deverá permitir:

- Cadastrar, editar e excluir conteúdos.
- Gerenciar disciplinas e assuntos.
- Cadastrar e revisar questões.
- Gerenciar provas anteriores.
- Cadastrar editais, bancas e concursos.
- Gerenciar simulados.
- Acompanhar informações gerais da plataforma.
- Configurar limites de utilização da inteligência artificial.

Não deverá existir cadastro público de administradores ou professores. O acesso administrativo deverá ser protegido por autenticação e autorização no servidor, com controle adequado de permissões e políticas de segurança no banco de dados.

# 6. Organização do produto

A plataforma será organizada em duas áreas principais:

## 6.1 Área ENEM

A área ENEM deverá contemplar:

- Organização por áreas do conhecimento e disciplinas.
- Trilhas de aprendizagem.
- Diagnóstico de conhecimentos.
- Biblioteca de conteúdos.
- Questões e simulados.
- Preparação para redação.
- Acompanhamento de desempenho.
- Estimativas de desempenho e notas.

A plataforma poderá apresentar estimativas de TRI, desde que não prometa reproduzir o cálculo oficial do INEP. Estimativas de redação não deverão ser apresentadas como notas oficiais do ENEM.

Quando houver informações suficientes, a plataforma poderá auxiliar o estudante a comparar cursos, instituições, pesos e possibilidades de ingresso.

## 6.2 Área de concursos públicos

A área de concursos deverá permitir a organização dos estudos conforme:

- Edital.
- Instituição.
- Cargo.
- Banca examinadora.
- Disciplinas.
- Conteúdos programáticos.

A administração poderá cadastrar diferentes editais, instituições, cargos e bancas, sem limitar a plataforma a um único concurso. A partir dessas informações, o sistema deverá organizar conteúdos, questões e simulados relacionados ao objetivo selecionado pelo estudante.

# 7. Descrição dos módulos

## 7.1 Trilha de aprendizagem e nivelamento

A aprendizagem deverá seguir uma progressão obrigatória. O estudante não deverá avançar automaticamente apenas por concluir uma aula; o avanço dependerá da demonstração de domínio do conteúdo.

Os níveis de aprendizagem serão:

1. Básico.
2. Intermediário.
3. Avançado.
4. Nível de prova.

A plataforma deverá:

- Identificar conhecimentos prévios.
- Aplicar diagnósticos.
- Identificar dificuldades e lacunas.
- Recomendar conteúdos de revisão.
- Propor exercícios adequados ao nível.
- Permitir o avanço quando houver domínio demonstrado.
- Retomar conteúdos que ainda apresentem dificuldades.

Os critérios exatos para comprovação de domínio permanecem pendentes de definição.

## 7.2 Biblioteca de conteúdos

A biblioteca deverá ser organizada por área, disciplina, assunto e nível. Os materiais previstos incluem:

- Aulas escritas completas.
- Resumos estratégicos.
- Exemplos resolvidos passo a passo.
- Mapas mentais e esquemas.
- Videoaulas.
- Flashcards.
- Materiais em PDF.

A biblioteca deverá começar com um conjunto inicial de conteúdos revisados e organizados. Sua ampliação ocorrerá gradualmente.

## 7.3 Questões e exercícios

O sistema deverá oferecer:

- Questões por disciplina e assunto.
- Questões organizadas por nível de dificuldade.
- Questões de provas anteriores.
- Questões inéditas.
- Resolução comentada.
- Feedback após as respostas.
- Indicação dos conteúdos que precisam ser revisados.
- Caderno de erros para acompanhar dificuldades recorrentes.

As questões de provas anteriores deverão apresentar, quando disponível, a identificação da instituição, banca, ano e prova de origem.

Questões inéditas e questões importadas deverão passar por revisão antes de serem incorporadas ao banco oficial.

## 7.4 Simulados

### 7.4.1 ENEM

Para o ENEM, a plataforma deverá oferecer:

- Simulados organizados conforme a estrutura do exame.
- Possibilidade de realizar provas por área.
- Simulados completos.
- Acompanhamento do desempenho.

### 7.4.2 Concursos

Para concursos públicos, a plataforma deverá oferecer simulados organizados conforme edital, cargo, instituição e banca, com questões compatíveis com os conteúdos previstos no edital.

## 7.5 Inteligência artificial

A Lúmina contará com uma assistente de estudos baseada em inteligência artificial. As funcionalidades previstas são:

- Ajudar a montar cronogramas personalizados.
- Considerar disponibilidade de tempo, dificuldades, pesos das disciplinas e proximidade da prova.
- Explicar conteúdos de maneira didática.
- Responder dúvidas.
- Identificar lacunas de aprendizagem.
- Recomendar revisões e exercícios.
- Adaptar o cronograma conforme o desempenho.
- Auxiliar na análise de editais.
- Auxiliar na análise de provas anteriores.
- Orientar a preparação para o ENEM e concursos.

A IA deverá utilizar linguagem clara, acolhedora e didática, adaptando as explicações ao nível de conhecimento do estudante.

Na primeira versão, o uso da IA deverá ser gratuito para os estudantes, com limites configuráveis pela administração. Os limites e custos de utilização deverão ser considerados na arquitetura do sistema.

## 7.6 Laboratório de redação

A área de redação deverá possuir:

- Editor de redação.
- Envio de textos.
- Histórico de redações.
- Correção orientada pelas cinco competências do ENEM.
- Feedback por competência.
- Sugestões de melhoria.
- Comparação entre versões.
- Temas de redação.
- Repertórios socioculturais.
- Estudo de redações nota 1000.

Correções automatizadas deverão ser identificadas como estimativas e não como avaliações oficiais.

Os critérios específicos de correção da versão inicial permanecem pendentes de definição.

## 7.7 Cronograma de estudos

O estudante deverá poder organizar seus estudos com auxílio da inteligência artificial. O planejamento deverá considerar:

- Tempo disponível.
- Disciplinas.
- Dificuldades identificadas.
- Nível de domínio.
- Importância ou peso dos conteúdos.
- Proximidade da prova.
- Necessidade de revisões.

O cronograma deverá ser adaptado conforme a evolução do estudante.

## 7.8 Painel de desempenho

A plataforma deverá apresentar informações sobre:

- Horas de estudo.
- Questões respondidas.
- Percentual de acertos.
- Erros.
- Desempenho por disciplina.
- Nível de domínio por assunto.
- Evolução ao longo do tempo.
- Metas e progresso.

Essas informações deverão ser apresentadas de maneira visual e compreensível.

## 7.9 Gamificação

A plataforma poderá utilizar elementos de gamificação para incentivar a continuidade dos estudos. Os elementos previstos são:

- Metas.
- Conquistas.
- Sequência de estudos.
- Pontuação.
- Indicadores de progresso.

A gamificação deverá ser moderada, sem tornar rankings obrigatórios ou prejudicar a experiência de aprendizagem.

As regras detalhadas de pontuação e gamificação permanecem pendentes de definição.

## 7.10 Modelo de acesso e custos

Na primeira versão, as funcionalidades deverão ser disponibilizadas gratuitamente aos estudantes.

O uso da inteligência artificial também deverá ser gratuito para os estudantes, respeitando limites de utilização configuráveis pela administração. A arquitetura deverá permitir o controle de consumo e custos dos serviços externos utilizados.

# 8. Requisitos funcionais

## RF01 — Cadastro e autenticação de estudantes

O sistema deverá permitir que estudantes criem contas, autentiquem-se e acessem suas informações e recursos por meio do acesso público.

## RF02 — Seleção entre ENEM e Concursos

O sistema deverá permitir que o estudante escolha entre as áreas ENEM e Concursos públicos e organize seus estudos dentro da modalidade selecionada.

## RF03 — Diagnóstico de aprendizagem

O sistema deverá aplicar diagnósticos para identificar conhecimentos prévios, dificuldades e lacunas de aprendizagem.

## RF04 — Trilhas de nivelamento

O sistema deverá disponibilizar trilhas progressivas nos níveis básico, intermediário, avançado e nível de prova. O estudante não deverá avançar apenas pela conclusão de aulas e deverá retomar conteúdos associados a dificuldades ainda presentes.

## RF05 — Biblioteca de conteúdos

O sistema deverá disponibilizar uma biblioteca organizada por área, disciplina, assunto e nível, incluindo os formatos de conteúdo previstos no escopo.

## RF06 — Questões e exercícios

O sistema deverá permitir a resolução de questões por disciplina, assunto e nível de dificuldade, incluindo questões de provas anteriores e questões inéditas.

## RF07 — Resolução comentada e caderno de erros

O sistema deverá apresentar resoluções comentadas e feedback após as respostas. Deverá também indicar conteúdos a revisar e manter um caderno de erros para acompanhar dificuldades recorrentes.

## RF08 — Simulados

O sistema deverá oferecer simulados completos e por área para o ENEM, além de simulados organizados conforme edital, cargo, instituição e banca para concursos públicos.

## RF09 — Assistente de inteligência artificial

O sistema deverá disponibilizar uma assistente de estudos baseada em inteligência artificial para apoiar explicações, dúvidas, diagnósticos, revisões, cronogramas e análise de editais e provas.

## RF10 — Cronograma personalizado

O sistema deverá permitir ao estudante organizar seus estudos com um cronograma personalizado e adaptável, considerando disponibilidade, dificuldades, nível de domínio, importância dos conteúdos, proximidade da prova e revisões.

## RF11 — Laboratório de redação

O sistema deverá disponibilizar editor e histórico de redações, feedback por competência, temas, repertórios, comparação entre versões e recursos de estudo sobre redações.

## RF12 — Área de concursos e editais

O sistema deverá organizar concursos por edital, instituição, cargo, banca, disciplinas e conteúdos programáticos e relacionar esses dados a conteúdos, questões e simulados.

## RF13 — Painel de desempenho

O sistema deverá registrar e apresentar horas de estudo, questões respondidas, acertos, erros, desempenho por disciplina, nível de domínio, evolução, metas e progresso.

## RF14 — Gamificação

O sistema poderá utilizar metas, conquistas, sequência de estudos, pontuação e indicadores de progresso, sem tornar rankings obrigatórios.

## RF15 — Recursos de acessibilidade

O sistema deverá oferecer recursos compatíveis com interface responsiva, modo claro e escuro, boa legibilidade, contraste adequado, navegação acessível, leitura de conteúdo em áudio, legendas e transcrições quando aplicáveis.

## RF16 — Painel administrativo

O sistema deverá fornecer um painel privado para administradores gerenciarem conteúdos, disciplinas, assuntos, questões, provas anteriores, editais, bancas, concursos, simulados, informações gerais e limites de uso da IA.

## RF17 — Gerenciamento e revisão de conteúdos e questões

O sistema deverá permitir o cadastro, edição, exclusão e revisão de conteúdos e questões. Questões inéditas e importadas deverão ser revisadas antes de integrarem o banco oficial.

# 9. Requisitos não funcionais

## 9.1 Segurança

- O sistema deverá proteger dados pessoais dos estudantes.
- A autenticação deverá ser segura.
- Os acessos administrativos deverão ser protegidos por autenticação e autorização no servidor.
- As permissões deverão ser aplicadas de forma adequada.
- Credenciais e chaves de API deverão permanecer fora do código público.
- O banco de dados deverá contar com políticas de segurança apropriadas.

## 9.2 Privacidade

- O sistema deverá considerar os princípios da LGPD.
- Informações pessoais não deverão ser expostas desnecessariamente.
- A política definitiva de retenção e exclusão de dados permanece pendente de definição.

## 9.3 Responsividade

- A plataforma deverá ser utilizável em diferentes tamanhos de tela.
- Os módulos e conteúdos deverão se adaptar a dispositivos e resoluções distintos.

## 9.4 Acessibilidade

- A interface deverá priorizar navegação acessível, boa legibilidade e contraste adequado.
- O sistema deverá oferecer modo claro e escuro.
- Recursos de áudio, legendas e transcrições deverão ser considerados quando aplicáveis.
- A organização visual deverá evitar excesso de informações.

## 9.5 Desempenho

- O sistema deverá suportar o uso das funcionalidades previstas de forma adequada.
- Limites de utilização da inteligência artificial deverão ser configuráveis pela administração.
- O consumo e os custos dos serviços externos utilizados pela IA deverão ser controláveis.

## 9.6 Manutenibilidade e organização

- O código deverá ser organizado de maneira clara e manutenível.
- Os dados e módulos deverão ser estruturados para permitir evolução gradual da biblioteca e das funcionalidades.

## 9.7 Integridade dos dados

- Os dados da plataforma deverão ser armazenados e atualizados preservando sua integridade.
- Questões, conteúdos e demais registros administrativos deverão passar pelos controles previstos antes de serem incorporados aos recursos oficiais.

## 9.8 Controle de permissões

- Usuários estudantes não deverão possuir permissões administrativas.
- Não deverá haver cadastro público de administradores ou professores.
- Os recursos administrativos deverão exigir autorização adequada.

# 10. Segurança e privacidade

A plataforma deverá:

- Proteger dados pessoais dos estudantes.
- Utilizar autenticação segura.
- Aplicar permissões adequadas.
- Proteger o acesso administrativo.
- Manter chaves de API fora do código público.
- Utilizar políticas de segurança no banco de dados.
- Considerar a LGPD.
- Evitar exposição desnecessária de informações pessoais.

O provedor de inteligência artificial e o domínio e a hospedagem definitivos permanecem pendentes de definição.

# 11. Critérios de aceitação

A primeira versão será considerada funcional quando:

- Estudantes puderem criar contas e acessar a plataforma.
- As áreas ENEM e Concursos estiverem separadas e acessíveis.
- A biblioteca inicial de conteúdos estiver disponível.
- O estudante puder realizar diagnósticos.
- Questões puderem ser resolvidas e seus resultados registrados.
- Desempenho e erros puderem ser acompanhados.
- Trilhas de aprendizagem estiverem disponíveis e respeitarem a progressão por domínio.
- O cronograma básico puder ser criado e utilizado.
- As funcionalidades essenciais da assistente de inteligência artificial estiverem acessíveis dentro dos limites definidos.
- O laboratório de redação estiver disponível em sua versão inicial.
- O painel administrativo estiver protegido e permitir o gerenciamento essencial.
- A plataforma estiver responsiva e oferecer acessibilidade básica.
- Os limites de uso e consumo dos serviços externos de IA estiverem configuráveis.

# 12. Escopo da primeira versão (MVP)

A primeira versão deverá priorizar uma plataforma funcional, utilizável e organizada. Como o prazo inicial de desenvolvimento é curto, o MVP deverá incluir:

- Estrutura principal da plataforma.
- Cadastro e autenticação.
- Áreas ENEM e Concursos.
- Biblioteca inicial de conteúdos revisados.
- Trilhas de aprendizagem.
- Questões e registro de desempenho.
- Cronograma básico.
- Integração inicial com inteligência artificial.
- Laboratório de redação em versão inicial.
- Painel administrativo protegido.

O MVP não deverá prometer uma biblioteca completa de milhares de conteúdos. Conteúdos e questões disponíveis no lançamento permanecerão limitados ao conjunto inicialmente revisado e organizado, e a expansão deverá acontecer gradualmente.

# 13. Indicadores de sucesso

A plataforma deverá permitir o acompanhamento de indicadores como:

- Número de estudantes cadastrados.
- Frequência de utilização.
- Quantidade de conteúdos concluídos.
- Evolução no desempenho.
- Taxa de acertos.
- Redução de erros recorrentes.
- Utilização dos recursos de inteligência artificial.
- Continuidade dos estudos.

## 13.1 Forma de acompanhamento

Os indicadores deverão ser apresentados de maneira compreensível no painel de desempenho do estudante e nas informações gerais disponíveis ao administrador.

As regras específicas de cálculo e apresentação de metas permanecem pendentes de definição.

# 14. Pontos pendentes

As seguintes decisões ainda não foram definidas e não devem ser presumidas neste documento:

- Identidade visual definitiva.
- Domínio e hospedagem definitivos.
- Provedor de inteligência artificial.
- Critérios exatos para comprovação de domínio dos conteúdos.
- Regras detalhadas de pontuação e gamificação.
- Política definitiva de retenção e exclusão de dados.
- Critérios específicos de correção de redação.
- Conteúdos e questões que estarão disponíveis no lançamento.
- Limites exatos de utilização da inteligência artificial.
- Regras específicas de estimativas de TRI e redação.
- Prazos e metas quantitativas da primeira versão.

O PRD poderá ser atualizado conforme as decisões do projeto evoluírem.