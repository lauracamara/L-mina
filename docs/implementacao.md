# Matriz de implementação da Lúmina

As cinco migrações de `f383e2e` e as duas incrementais de `c8e13c0` estão aplicadas no Lumina Staging. As incrementais passaram na [execução #8 do GitHub Actions](https://github.com/lauracamara/L-mina/actions/runs/47701257825), nos jobs SQL e HTTP. Após o dry-run e a confirmação manual, o roteiro verificou sete migrações no histórico, 30 tabelas com `FORCE ROW LEVEL SECURITY` e a reserva de cota restrita ao papel de serviço. A produção permanece suspensa.

As duas contas fictícias foram conferidas no Auth. A proprietária confirmou a transação que atribuiu o papel administrativo somente à conta destinada à curadoria e publicou duas aulas do catálogo fictício. A conta estudante ficou sem papel administrativo. A chave pública foi aceita pelo Auth do Staging e a API recusou consultas anônimas a perfis e gabaritos.

Em 06/12/2026, o teste conectado confirmou login e renovação da sessão, criação e edição de perfis, persistência das preferências, isolamento entre contas, permissão editorial, prática, histórico de simulado, trilha, reagendamento, conclusão de sessão e envio de versão de redação. O teste usou as contas fictícias e preservou os registros para conferência. A recuperação por e-mail e o percurso completo pelo painel visual continuam separados desse teste.

O percurso visual conectado posterior incluiu os dois papéis e uma versão fictícia de redação gravada e relida. A correção de largura mínima em `dbc5a67` foi retestada na demonstração com 24 verificações de páginas a 320 px nos temas claro e escuro. O navegador também confirmou a tela de conclusão e os próximos passos do diagnóstico demonstrativo.

O ensaio manual da versão hospedada `8253d55` confirmou login da conta fictícia, leitura do perfil, releitura do diagnóstico concluído e acesso aos sete módulos conectados (biblioteca, questões, trilhas, cronograma, progresso, simulados e redação). Na [demonstração acadêmica pública](https://lumina-zeta-blush.vercel.app/demo), o acesso sem sessão da Vercel, o cadastro fechado, a navegação a 320 px e a correção com persistência local da prática também foram verificados. O Supabase de destino é o Lumina Staging, com `disable_signup=true`. A função do tutor respondeu HTTP 503 com a IA desativada.

Em 07/12/2026, a Vercel publicou o commit `5fe4e08730e6cddbe1c9c07cf1d125cc8a7da94d` no domínio oficial. A revisão recupera a composição original da página inicial e preserva o portal refinado de `3c4a8c9`. A conferência no navegador sem sessão verificou a landing restaurada, a entrada em `/demo`, a abertura do Tutor em estado desativado e a página de cadastro indisponível. A publicação usa exclusivamente o Lumina Staging, cujo Auth confirmou `disable_signup=true`.

| PRD | Entrega e evidência disponível | Validação ou decisão pendente |
| --- | --- | --- |
| RF01 Cadastro e autenticação | Login e perfil verificados no site hospedado. PKCE, rotas protegidas e recuperação implementados. Cadastro público fechado no site acadêmico e no Auth do Staging | Verificar a entrega do link de recuperação com uma caixa de teste que receba mensagens |
| RF02 Modalidade | Seleção de ENEM ou Concursos e rotina editável no perfil, salva na conta autenticada | Persistência entre sessões e dispositivos no Staging |
| RF03 Diagnóstico | Ensaio conectado aprovado com uma questão fictícia. Atribuição administrativa, proteção do gabarito, isolamento e conclusão verificados. O site hospedado releu o status persistido e exibiu os próximos passos | Ampliar o acervo reservado após revisão pedagógica |
| RF04 Trilhas | Assuntos ordenados por pendências. Cálculo de domínio e data de revisão por modalidade, assunto e nível a partir das últimas respostas válidas | Critérios aprovados para o piloto. Ativação no Staging e validação com volume suficiente aguardam autorização |
| RF05 Biblioteca | Filtros por modalidade, disciplina, assunto e nível. O lote v3 foi publicado no Staging e a API do estudante confirmou 11 aulas, 11 questões, 33 alternativas e 4 temas. A biblioteca conectada foi conferida na modalidade ENEM | Anexos, áudio e vídeo ficam para outra etapa |
| RF06–07 Exercícios e revisão | Prática com filtros, correção por RPC e caderno ligado ao assunto. O acesso autenticado a questões foi confirmado na versão hospedada e o modo público registrou e releu uma tentativa fictícia | Curar questões de provas anteriores e ampliar o acervo inédito |
| RF08 Simulados | Simulado de prática por modalidade e edital, com conferência, resultado e histórico. RPC validada por HTTP, histórico conferido no ensaio conectado e página aberta na versão hospedada | Simulados completos e por área no ENEM. Ampliar a seleção por cargo, instituição e banca em Concursos |
| RF09 IA | Endpoint autenticado na Vercel, escopo de redação validado por RLS e cotas no banco. Dois ensaios do piloto foram registrados e seus Previews foram removidos. A revisão acrescenta janela flutuante e tela inteira com conversa em memória | O chat novo foi validado com respostas simuladas. A IA fica desativada na demonstração acadêmica. Uso ao vivo exige autorização específica |
| RF10 Cronograma | Agendamento, reagendamento e registro de sessões verificados no teste conectado. Cronograma acessado na versão hospedada | Periodicidade, atualização automática e pesos seguem pendentes |
| RF11 Redação | Redação e versões persistidas, temas publicados, envio da versão e devolutiva qualitativa em cinco competências. Estimativa experimental separada das avaliações humanas | Definir disponibilidade de avaliadores e testar a estimativa com textos fictícios após autorização. Repertórios pendentes |
| RF12 Editais | Catálogo persistido, vinculação editorial de assuntos a disciplinas, materiais e prática. Publicação exige revisão | Testes conectados, vínculos de provas oficiais e dados editoriais |
| RF13 Desempenho | Tentativas, acertos, minutos, evidências por assunto e gráfico dos últimos sete dias | Validação autenticada e indicadores de domínio após os critérios pedagógicos |
| RF14 Gamificação | Meta de frequência semanal, sequência e marcos pessoais. Pontos e ranking ficaram fora do MVP aprovado | Conferir atualização dos marcos com atividades conectadas |
| RF15 Acessibilidade | Temas claro e escuro, navegação por teclado, formulários rotulados e gráficos com rótulos textuais | Verificação abrangente com tecnologias assistivas e futuros conteúdos multimídia |
| RF16–17 Administração | Indicadores do catálogo carregado, disciplinas, assuntos, editais, temas, atribuição diagnóstica e rascunhos de aulas e questões com revisão. Permissões editoriais confirmadas no teste conectado | Gestão de provas oficiais e configuração das cotas de IA pelo painel |

## Critérios atuais de revisão

Na revisão pedagógica completa do lote introdutório, cada aula foi confrontada com a habilidade praticada, o enunciado, as três alternativas, o gabarito e a explicação. As sete duplas de ENEM cobrem Matemática, Linguagens, História, Geografia, Biologia, Química e Física. As quatro de Concursos cobrem conectivos, negação lógica, planilhas e motivação administrativa. Os dois temas de ENEM pedem análise e propostas, e os de Concursos trabalham clareza e organização de dados. O material é autoral, introdutório e demonstrativo. A explicação de motivação foi conferida com o art. 50 da legislação federal, preservada a ressalva sobre o regime aplicável. [Lei nº 9.784/1999, art. 50](https://www.planalto.gov.br/ccivil_03/leis/l9784.htm)

O lote v3 especifica “concentração em massa, em g/L” na questão de Química. A transação confere o rascunho anterior, as alternativas e a justificativa e aplica a correção no mesmo fluxo editorial. A proprietária autorizou a publicação e confirmou a conclusão no terminal do Lumina Staging. O lote contém 26 itens de prática e leitura, com 33 alternativas e 11 gabaritos comentados. O diagnóstico reservado ficou fora da transação.

O ensaio autenticado confirmou que os quatro temas publicados estão disponíveis pela API ao estudante, dois por modalidade. No laboratório de redação, o painel **Temas para praticar** exibiu os dois temas do ENEM, modalidade ativa na conta fictícia. A biblioteca e a questão de Química também foram conferidas na interface conectada. Uma reexecução podia acusar erro ao tentar criar o arquivo de evidência já existente. O roteiro privado agora preserva e aceita uma evidência idêntica.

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

1. Abra a [demonstração acadêmica](https://lumina-zeta-blush.vercel.app/demo) em janela privada. Mostre a escolha da modalidade, a biblioteca e uma questão de prática com feedback. Essa área funciona sem login e registra dados fictícios apenas no navegador.
2. Mostre trilhas e cronograma, depois abra simulados e redação. Use um tema e um texto fictícios. Indique o que é demonstrativo e o que usa dados persistidos no Staging.
3. Para a parte conectada, entre com a conta fictícia fornecida à equipe. Mostre o perfil e o diagnóstico já concluído, com status e próximos passos. Exiba o histórico de prática ou simulado sem compartilhar credenciais durante a apresentação.
4. Informe que o cadastro público está fechado, a IA fica reservada ao Preview privado após autorização e o lote editorial está no catálogo conectado ao Staging. O teste real de e-mail de recuperação exige uma caixa de teste com recebimento.

### Pendências para a entrega acadêmica

- O lote v3 está confirmado na API autenticada e nas telas conectadas da modalidade ENEM. `/demo` usa catálogo fictício próprio.
- Mostrar a recuperação de senha, a progressão por domínio e o Tutor conforme a evidência disponível. A entrega real de e-mail e a ativação da política de domínio no Staging permanecem pendentes. Para apresentar o Tutor, use o registro do segundo ensaio ou siga o procedimento de ativação controlada. [Roteiro do piloto](piloto-ia.md)
- O cadastro público fica bloqueado na demonstração. Os simulados completos, a ampliação do catálogo, os repertórios e os formatos multimídia seguem como escopo do produto.

### Validação com as contas fictícias

O roteiro local `Validar-Contas-Staging.ps1` chama `tests/staging-smoke.mjs` com as senhas fornecidas em campos mascarados em uma janela local. As senhas são transmitidas ao processo por entrada padrão. Nenhuma credencial integra a saída. O teste verifica login, renovação de sessão, perfil, preferências, acesso editorial, questões, simulado, trilha, cronograma, sessão e envio de redação. Ele cria registros identificados como fictícios apenas na conta de estudante confirmada e verifica o isolamento ao consultá-los com a outra conta. A entrega de links de recuperação exige uma caixa de e-mail de teste com recebimento e fica separada deste roteiro.

Em 06/12/2026, `tests/Run-StagingDiagnostic.ps1` concluiu o ensaio conectado no Lumina Staging após confirmação no terminal. A conta administrativa atribuiu uma questão reservada fictícia e o estudante registrou a resposta e concluiu a avaliação no navegador. O marcador final confirmou o isolamento entre as contas, a proteção do gabarito, da correção individual e do resultado privado, a reabertura do status persistido e a navegação para trilhas e cronograma. A questão única validou o fluxo técnico. Os critérios de domínio foram verificados separadamente em PostgreSQL descartável.
