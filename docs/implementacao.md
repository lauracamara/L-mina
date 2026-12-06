# Matriz de implementação da Lúmina

As cinco migrações de `f383e2e` e as duas incrementais de `c8e13c0` estão aplicadas no Lumina Staging. As incrementais passaram na [execução #8 do GitHub Actions](https://github.com/lauracamara/L-mina/actions/runs/47701257825), nos jobs SQL e HTTP. Após o dry-run e a confirmação manual, o roteiro verificou sete migrações no histórico, 30 tabelas com `FORCE ROW LEVEL SECURITY` e a reserva de cota restrita ao papel de serviço. A produção permanece suspensa.

As duas contas fictícias foram conferidas no Auth. A proprietária confirmou a transação que atribuiu o papel administrativo somente à conta destinada à curadoria e publicou duas aulas do catálogo fictício. A conta estudante ficou sem papel administrativo. A chave pública foi aceita pelo Auth do Staging e a API recusou consultas anônimas a perfis e gabaritos.

Em 06/12/2026, o teste conectado confirmou login e renovação da sessão, criação e edição de perfis, persistência das preferências, isolamento entre contas, permissão editorial, prática, histórico de simulado, trilha, reagendamento, conclusão de sessão e envio de versão de redação. O teste usou as contas fictícias e preservou os registros para conferência. A recuperação por e-mail e o percurso completo pelo painel visual continuam separados desse teste.

O percurso visual conectado posterior incluiu os dois papéis e uma versão fictícia de redação gravada e relida. A correção de largura mínima em `dbc5a67` foi retestada na demonstração com 24 verificações de páginas a 320 px nos temas claro e escuro. O navegador também confirmou a tela de conclusão e os próximos passos do diagnóstico demonstrativo.

| PRD | Entrega disponível localmente | Validação ou decisão pendente |
| --- | --- | --- |
| RF01 Cadastro e autenticação | Cadastro, login, sessão PKCE, recuperação, rotas protegidas e perfil ligados ao Supabase Auth. Chave pública do Staging aceita | Ensaio com as contas fictícias e teste de recuperação com uma caixa que receba mensagens |
| RF02 Modalidade | Seleção de ENEM ou Concursos e rotina editável no perfil, salva na conta autenticada | Persistência entre sessões e dispositivos no Staging |
| RF03 Diagnóstico | Atribuição administrativa por modalidade e questões reservadas. Ao concluir, o estudante vê status e links para trilhas e cronograma | Ensaio conectado aprovado no Staging com uma questão fictícia, incluindo isolamento, proteção do gabarito e conclusão persistida |
| RF04 Trilhas | Assuntos ordenados por pendências. Cálculo de domínio e data de revisão por modalidade, assunto e nível a partir das últimas respostas válidas | Critérios aprovados para o piloto. Ativação no Staging e validação com volume suficiente aguardam autorização |
| RF05 Biblioteca | Filtros por modalidade, disciplina, assunto e nível. Após ensaio em PostgreSQL descartável e confirmação manual, o Staging recebeu 11 aulas, 11 questões, 33 alternativas, 11 gabaritos e 4 temas em rascunho | Revisão editorial antes da publicação dos materiais e validação de anexos, áudio e vídeo |
| RF06–07 Exercícios e revisão | Prática com filtros por disciplina, assunto e dificuldade, correção por RPC e caderno ligado aos materiais do assunto | Percurso autenticado com catálogo e ampliação das fontes de questões |
| RF08 Simulados | Simulado de prática transacional por modalidade e, em Concursos, por assuntos vinculados ao edital. Navegação e conferência antes do envio, resultado e histórico próprios. RPC validada por HTTP no runner | Validação conectada. Provas oficiais completas e tempo de prova |
| RF09 IA | Endpoint autenticado na Vercel, escopo de redação validado por RLS, limite global e por conta no banco. Tutor no painel, explicações após prática e sugestões de revisão | Teste real com o provedor, aprovação de tratamento de dados e ativação. Chaves somente no servidor |
| RF10 Cronograma | Criação, agendamento, reagendamento e registro de sessões pelos contratos existentes | Testar no Staging. Periodicidade, atualização automática e pesos seguem pendentes |
| RF11 Redação | Redação e versões persistidas, temas publicados, envio da versão e devolutiva qualitativa em cinco competências. Estimativa experimental separada das avaliações humanas | Definir disponibilidade de avaliadores e testar a estimativa com textos fictícios após autorização. Repertórios pendentes |
| RF12 Editais | Catálogo persistido, vinculação editorial de assuntos a disciplinas, materiais e prática. Publicação exige revisão | Testes conectados, vínculos de provas oficiais e dados editoriais |
| RF13 Desempenho | Tentativas, acertos, minutos, evidências por assunto e gráfico dos últimos sete dias | Validação autenticada e indicadores de domínio após os critérios pedagógicos |
| RF14 Gamificação | Meta de frequência semanal, sequência e marcos pessoais. Pontos e ranking ficaram fora do MVP aprovado | Conferir atualização dos marcos com atividades conectadas |
| RF15 Acessibilidade | Temas claro e escuro, navegação por teclado, formulários rotulados e gráficos com rótulos textuais | Verificação abrangente com tecnologias assistivas e futuros conteúdos multimídia |
| RF16–17 Administração | Indicadores do catálogo carregado, disciplinas, assuntos, editais, temas, atribuição diagnóstica e rascunhos de aulas e questões com revisão | Validar com administrador fictício. Gestão de provas oficiais |

## Critérios atuais de revisão

O caderno considera a última tentativa de cada questão publicada de prática. As sugestões priorizam questões com erro ainda pendente e recorrência de erros. Um novo acerto resolve a pendência. A sequência e a meta semanal contam dias com tentativas ou sessões concluídas. Uma regra aprovada pode configurar mínimo de questões distintas, percentual de acertos e intervalo de revisão por modalidade. O cálculo usa a última tentativa de cada questão, agrupa por assunto e nível e indica a data pelo intervalo desde a última prática em UTC. Replanejar exige confirmação do estudante. Nenhuma regra vem ativada e nenhuma promoção por frequência é concedida.

O piloto aprovado exige pelo menos seis questões distintas por assunto e nível, com mínimo de 80% de acerto nas últimas respostas e revisão em sete dias. A configuração por modalidade já existe em `learning_policies`. Uma regressão em PostgreSQL descartável confirmou que cinco questões com acerto integral são insuficientes, cinco acertos de seis atingem o critério e uma nova resposta incorreta pode retirar o domínio. A ativação no Staging depende de autorização separada. Uma avaliação fictícia de questão única verifica somente o fluxo diagnóstico.

## Piloto de IA e comparação anterior de provedores

O [roteiro do piloto](piloto-ia.md) descreve a configuração em Preview, os limites propostos e os casos em português.

- OpenAI oferece medição por token e modelos de faixas de preço diferentes. Avaliar qualidade em explicações em português com rubricas e textos fictícios. [Preços da API](https://platform.openai.com/pricing/)
- Gemini Developer API oferece uma modalidade gratuita para modelos selecionados. O fornecedor informa que conteúdo dessa modalidade pode ser usado para aprimorar produtos, o que afasta seu uso com redações e registros reais nesta fase. [Preços e condições da API](https://ai.google.dev/gemini-api/docs/pricing)
- GroqCloud publica limites gratuitos por modelo e organização. Avaliar a qualidade em português e a disponibilidade nos cenários de carga antes de escolher um modelo. [Limites da API](https://console.groq.com/docs/rate-limits)

**GroqCloud com `openai/gpt-oss-120b`** foi aprovado para o piloto. A qualidade será medida com exemplos fictícios de ENEM e Concursos. Confira no painel a disponibilidade e a franquia da organização antes da primeira chamada autorizada. O piloto usa a modalidade gratuita. [Modelos e preços](https://console.groq.com/docs/models) · [Limites](https://console.groq.com/docs/rate-limits)

O Groq informa que a inferência geralmente não retém o conteúdo, com exceções para confiabilidade e abuso, e oferece Zero Data Retention. Metadados de uso são coletados pelo fornecedor e a localização informada é nos Estados Unidos. A integração usa apenas inferência síncrona. A opção de ativar o serviço exige verificar os controles de retenção e aprovar a transferência de dados. Até lá, use amostras fictícias. [Tratamento de dados](https://console.groq.com/docs/your-data)

Na Vercel, `/api/study-assistant` valida a sessão no Auth do Staging, consulta o acesso à versão de redação com o JWT do estudante e reserva a cota atômica. O servidor exige `LUMINA_AI_PILOT_USER_IDS`. A lista de variáveis, os casos e a sequência de ativação estão no [roteiro do piloto](piloto-ia.md).

## Primeira apresentação conectada

1. Configure a URL e a chave pública do Lumina Staging no ambiente local. Rode `npm run dev -- --mode staging --host 127.0.0.1 --port 4179`. Cadastre dois endereços fictícios sob controle da equipe para confirmar os e-mails e testar a recuperação pelo mesmo navegador.
2. Abra o catálogo aprovado, responda uma questão incorporando-a ao caderno e ao gráfico, crie e reagende uma atividade e registre uma sessão. Com a segunda conta, confirme que nenhum registro da primeira aparece. Exiba a bibliografia e o tema vindo do catálogo quando estiverem publicados.
3. Depois das migrações incrementais, atribua um diagnóstico com a conta administrativa e conclua-o sem expor o resultado privado. Faça um simulado de prática, abra o histórico, salve uma versão de redação e registre o envio. Use `/demo` para apresentar fluxos sem rede.
4. Na Vercel, configure as variáveis públicas para o Staging, confirme as rotas de `vercel.json` e cadastre no Auth os redirecionamentos `/app` e `/nova-senha` apenas no domínio autorizado. Commit, push e publicação exigem aprovação manual.

### Validação com as contas fictícias

O roteiro local `Validar-Contas-Staging.ps1` chama `tests/staging-smoke.mjs` com as senhas fornecidas em campos mascarados em uma janela local. As senhas são transmitidas ao processo por entrada padrão. Nenhuma credencial integra a saída. O teste verifica login, renovação de sessão, perfil, preferências, acesso editorial, questões, simulado, trilha, cronograma, sessão e envio de redação. Ele cria registros identificados como fictícios apenas na conta de estudante confirmada e verifica o isolamento ao consultá-los com a outra conta. A entrega de links de recuperação exige uma caixa de e-mail de teste com recebimento e fica separada deste roteiro.

Em 06/12/2026, `tests/Run-StagingDiagnostic.ps1` concluiu o ensaio conectado no Lumina Staging após confirmação no terminal. A conta administrativa atribuiu uma questão reservada fictícia e o estudante registrou a resposta e concluiu a avaliação no navegador. O marcador final confirmou o isolamento entre as contas, a proteção do gabarito, da correção individual e do resultado privado, a reabertura do status persistido e a navegação para trilhas e cronograma. A questão única validou o fluxo técnico. Os critérios de domínio foram verificados separadamente em PostgreSQL descartável.
