# Matriz de implementação da Lúmina

As cinco migrações de `f383e2e` e as duas incrementais de `c8e13c0` estão aplicadas no Lumina Staging. As incrementais passaram na [execução #8 do GitHub Actions](https://github.com/lauracamara/L-mina/actions/runs/47701257825), nos jobs SQL e HTTP. Após o dry-run e a confirmação manual, o roteiro verificou sete migrações no histórico, 30 tabelas com `FORCE ROW LEVEL SECURITY` e a reserva de cota restrita ao papel de serviço. A produção permanece suspensa.

As duas contas fictícias foram conferidas no Auth. A proprietária confirmou a transação que atribuiu o papel administrativo somente à conta destinada à curadoria e publicou duas aulas do catálogo fictício. A conta estudante ficou sem papel administrativo. A chave pública foi aceita pelo Auth do Staging e a API recusou consultas anônimas a perfis e gabaritos.

Em 06/12/2026, o teste conectado confirmou login e renovação da sessão, criação e edição de perfis, persistência das preferências, isolamento entre contas, permissão editorial, prática, histórico de simulado, trilha, reagendamento, conclusão de sessão e envio de versão de redação. O teste usou as contas fictícias e preservou os registros para conferência. A recuperação por e-mail e o percurso completo pelo painel visual continuam separados desse teste.

| PRD | Entrega disponível localmente | Validação ou decisão pendente |
| --- | --- | --- |
| RF01 Cadastro e autenticação | Cadastro, login, sessão PKCE, recuperação, rotas protegidas e perfil ligados ao Supabase Auth. Chave pública do Staging aceita | Ensaio com as contas fictícias e teste de recuperação com uma caixa que receba mensagens |
| RF02 Modalidade | Seleção de ENEM ou Concursos e rotina editável no perfil, salva na conta autenticada | Persistência entre sessões e dispositivos no Staging |
| RF03 Diagnóstico | Atribuição por administrador autorizado, por modalidade e questões reservadas. Estudante recebe e conclui pela interface existente | Testar no Staging com as duas contas. Divulgação de resultados segue pendente |
| RF04 Trilhas | Assuntos ordenados por pendências. Cálculo de domínio e data de revisão por modalidade, assunto e nível a partir das últimas respostas válidas | Aprovar e ativar limites e intervalo. As regras começam desativadas e não promovem o nível |
| RF05 Biblioteca | Filtros por modalidade, disciplina, assunto e nível. Leitura de textos e catálogo demonstrativo | Carga fictícia aprovada manualmente e validação de anexos, áudio e vídeo |
| RF06–07 Exercícios e revisão | Prática com filtros por disciplina, assunto e dificuldade, correção por RPC e caderno ligado aos materiais do assunto | Percurso autenticado com catálogo e ampliação das fontes de questões |
| RF08 Simulados | Simulado de prática transacional por modalidade e, em Concursos, por assuntos vinculados ao edital. Navegação e conferência antes do envio, resultado e histórico próprios. RPC validada por HTTP no runner | Validação conectada. Provas oficiais completas e tempo de prova |
| RF09 IA | Endpoint autenticado na Vercel, escopo de redação validado por RLS, limite global e por conta no banco. Tutor no painel, explicações após prática e sugestões de revisão | Teste real com o provedor, aprovação de tratamento de dados e ativação. Chaves somente no servidor |
| RF10 Cronograma | Criação, agendamento, reagendamento e registro de sessões pelos contratos existentes | Testar no Staging. Periodicidade, atualização automática e pesos seguem pendentes |
| RF11 Redação | Redação e versões persistidas, temas publicados, envio da versão, painel de feedback por competência e estimativa experimental estruturada sem nota | Definir a disponibilidade de avaliadores e a rubrica. Validar estimativa com textos fictícios após autorização. Repertórios ainda pendentes |
| RF12 Editais | Catálogo persistido, vinculação editorial de assuntos a disciplinas, materiais e prática. Publicação exige revisão | Testes conectados, vínculos de provas oficiais e dados editoriais |
| RF13 Desempenho | Tentativas, acertos, minutos, evidências por assunto e gráfico dos últimos sete dias | Validação autenticada e indicadores de domínio após os critérios pedagógicos |
| RF14 Gamificação | Meta de frequência semanal, sequência e marcos para atividades recentes | Regras de pontuação e validação conectada |
| RF15 Acessibilidade | Temas claro e escuro, navegação por teclado, formulários rotulados e gráficos com rótulos textuais | Verificação abrangente com tecnologias assistivas e futuros conteúdos multimídia |
| RF16–17 Administração | Indicadores do catálogo carregado, disciplinas, assuntos, editais, temas, atribuição diagnóstica e rascunhos de aulas e questões com revisão | Validar com administrador fictício. Gestão de provas oficiais |

## Critérios atuais de revisão

O caderno considera a última tentativa de cada questão publicada de prática. As sugestões priorizam questões com erro ainda pendente e recorrência de erros. Um novo acerto resolve a pendência. A sequência e a meta semanal contam dias com tentativas ou sessões concluídas. Uma regra aprovada pode configurar mínimo de questões distintas, percentual de acertos e intervalo de revisão por modalidade. O cálculo usa a última tentativa de cada questão, agrupa por assunto e nível e indica a data pelo intervalo desde a última prática em UTC. Replanejar exige confirmação do estudante. Nenhuma regra vem ativada e nenhuma promoção por frequência é concedida.

Para um piloto pedagógico, a proposta é observar pelo menos seis questões distintas por assunto e nível, com mínimo de 80% nas últimas respostas e revisão em sete dias. Vale comparar essa configuração com uma amostra de oito questões antes de aprovar a regra. As três condições são configuráveis por modalidade. A gamificação permanece ligada à meta semanal e aos marcos já existentes, com indicação de quantos dias faltam, sem pontuação definida.

## Provedores de IA em avaliação

O [roteiro do piloto](piloto-ia.md) descreve a configuração em Preview, os limites propostos e os casos em português.

- OpenAI oferece medição por token e modelos de faixas de preço diferentes. Avaliar qualidade em explicações em português com rubricas e textos fictícios. [Preços da API](https://platform.openai.com/pricing/)
- Gemini Developer API oferece uma modalidade gratuita para modelos selecionados. O fornecedor informa que conteúdo dessa modalidade pode ser usado para aprimorar produtos, o que afasta seu uso com redações e registros reais nesta fase. [Preços e condições da API](https://ai.google.dev/gemini-api/docs/pricing)
- GroqCloud publica limites gratuitos por modelo e organização. Avaliar a qualidade em português e a disponibilidade nos cenários de carga antes de escolher um modelo. [Limites da API](https://console.groq.com/docs/rate-limits)

Para o piloto, a recomendação é **GroqCloud com `openai/gpt-oss-120b`**, listado como modelo de produção pelo fornecedor. É um candidato para explicações passo a passo e revisão didática em português. A qualidade precisa ser medida em exemplos fictícios de ENEM e Concursos. A franquia publicada para o modelo indica 30 requisições por minuto, 1.000 por dia, 8.000 tokens por minuto e 200.000 por dia, por organização. No plano pago, os valores publicados são US$ 0,33 por milhão de tokens de entrada e US$ 0,71 por milhão de saída. Como referência, 1.000 solicitações de 1.000 tokens de entrada e 800 de saída custariam cerca de US$ 0,90 nessas tarifas. Confirme os limites e preços no painel antes de habilitar cobranças. [Modelos e preços](https://console.groq.com/docs/models) · [Limites](https://console.groq.com/docs/rate-limits)

O Groq informa que a inferência geralmente não retém o conteúdo, com exceções para confiabilidade e abuso, e oferece Zero Data Retention. Metadados de uso são coletados pelo fornecedor e a localização informada é nos Estados Unidos. A integração usa apenas inferência síncrona. A opção de ativar o serviço exige verificar os controles de retenção e aprovar a transferência de dados. Até lá, use amostras fictícias. [Tratamento de dados](https://console.groq.com/docs/your-data)

Na Vercel, o endpoint `/api/study-assistant` valida a sessão no Auth do Staging, busca versões de redação usando o JWT do estudante e reserva a cota atômica antes de chamar o provedor. Após aprovação, configure `LUMINA_SUPABASE_URL`, `LUMINA_SUPABASE_PUBLISHABLE_KEY`, `LUMINA_SUPABASE_SECRET_KEY`, `GROQ_API_KEY`, `LUMINA_AI_ACCOUNT_LIMIT` e `LUMINA_AI_GLOBAL_LIMIT` somente no servidor. Habilite `LUMINA_AI_ENABLED=true` e `VITE_STAGING_AI_READY=true` depois de validar a configuração. O servidor sempre recusa outro projeto. Mantenha as chaves privilegiadas fora de variáveis `VITE_*`.

## Primeira apresentação conectada

1. Configure a URL e a chave pública do Lumina Staging no ambiente local. Rode `npm run dev -- --mode staging --host 127.0.0.1 --port 4179`. Cadastre dois endereços fictícios sob controle da equipe para confirmar os e-mails e testar a recuperação pelo mesmo navegador.
2. Abra o catálogo aprovado, responda uma questão incorporando-a ao caderno e ao gráfico, crie e reagende uma atividade e registre uma sessão. Com a segunda conta, confirme que nenhum registro da primeira aparece. Exiba a bibliografia e o tema vindo do catálogo quando estiverem publicados.
3. Depois das migrações incrementais, atribua um diagnóstico com a conta administrativa e conclua-o sem expor o resultado privado. Faça um simulado de prática, abra o histórico, salve uma versão de redação e registre o envio. Use `/demo` para apresentar fluxos sem rede.
4. Na Vercel, configure as variáveis públicas para o Staging, confirme as rotas de `vercel.json` e cadastre no Auth os redirecionamentos `/app` e `/nova-senha` apenas no domínio autorizado. Commit, push e publicação exigem aprovação manual.

### Validação com as contas fictícias

O roteiro local `Validar-Contas-Staging.ps1` chama `tests/staging-smoke.mjs` com as senhas fornecidas em campos mascarados em uma janela local. As senhas são transmitidas ao processo por entrada padrão. Nenhuma credencial integra a saída. O teste verifica login, renovação de sessão, perfil, preferências, acesso editorial, questões, simulado, trilha, cronograma, sessão e envio de redação. Ele cria registros identificados como fictícios apenas na conta de estudante confirmada e verifica o isolamento ao consultá-los com a outra conta. A entrega de links de recuperação exige uma caixa de e-mail de teste com recebimento e fica separada deste roteiro.
