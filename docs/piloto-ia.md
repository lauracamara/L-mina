# Piloto do tutor educacional

O piloto autorizado usa **GroqCloud com `openai/gpt-oss-120b`**. A tabela gratuita consultada em 06/12/2026 lista, por organização, 30 requisições por minuto, 1.000 por dia, 8.000 tokens por minuto e 200.000 por dia. Confira a franquia efetiva no painel da conta antes de qualquer novo ensaio. [Modelos e tarifas](https://console.groq.com/docs/models) · [Limites](https://console.groq.com/docs/rate-limits)

## Ativação controlada

1. Depois da aprovação, escolha uma organização Groq sem cobrança habilitada e confira os limites. Ative Zero Data Retention para inferência, quando disponível na conta. O provedor informa que retém metadados de uso. O conteúdo eventualmente retido fica nos Estados Unidos. [Tratamento de dados](https://console.groq.com/docs/your-data)
2. No painel da organização Groq aprovada, gere uma chave dedicada em **API Keys → Create API Key**. No projeto `lumina` da Vercel, abra **Settings → Environment Variables** e salve `GROQ_API_KEY` e `LUMINA_SUPABASE_SECRET_KEY` como **Secret**, somente no ambiente **Preview**. Cole as chaves diretamente no painel. Configure também `LUMINA_SUPABASE_PUBLISHABLE_KEY` e `LUMINA_SUPABASE_URL` no servidor, usando exclusivamente o Lumina Staging. As chaves privilegiadas ficam fora de `VITE_*`. [Chaves Groq](https://console.groq.com/keys) · [Variáveis Secret na Vercel](https://vercel.com/docs/environment-variables/sensitive-environment-variables)
3. Para o primeiro ensaio, configure `LUMINA_AI_PILOT_USER_IDS` com apenas o UUID da conta estudante fictícia autorizada no Staging. Uma lista ausente, vazia ou inválida impede a chamada. Use `LUMINA_AI_ACCOUNT_LIMIT=1` e `LUMINA_AI_GLOBAL_LIMIT=1` para limitar o ensaio a uma solicitação no dia. A reserva precede a chamada e uma falha do provedor a consome.
4. Após a autorização da primeira chamada, habilite `LUMINA_AI_ENABLED=true` no servidor e `VITE_STAGING_AI_READY=true` no frontend, apenas em Preview. Como o projeto está desvinculado do GitHub, publique o commit revisado pela CLI com destino explícito a Preview. Mantenha o domínio acadêmico público em Production com as duas variáveis `false`. Entre no Preview com a conta autorizada, confirme o aceite no tutor e envie o exemplo de desconto da tabela. Confira a explicação e registre apenas o resultado fictício. Amplie as cotas somente para um ensaio posterior aprovado. Para encerrar o piloto, revogue a chave dedicada no GroqCloud, desative as duas variáveis e gere um novo deploy de Preview. A revogação também bloqueia chamadas ao Groq a partir de URLs antigas de deploy.

## Resultado do primeiro ensaio

A proprietária confirmou o plano gratuito, o modelo disponível e a cobrança desligada. O Preview autenticado usou apenas o Lumina Staging e a conta fictícia do estudante, com uma solicitação diária permitida por conta e uma global. A telemetria mostrou um HTTP 401 no teste sem sessão e um HTTP 200 no único envio do exercício. A resposta exibida no Tutor calculou R$ 30,00 de desconto e R$ 120,00 como preço final, pelo abatimento e pela multiplicação por 0,80.

O exemplo mostrou os dois métodos corretamente. A tabela de dúvidas, porém, chamou de confusão a equivalência válida entre 20% e 0,2, embora o texto da mesma linha explicasse que o erro seria usar 2. A interface exibiu marcações de Markdown e LaTeX como texto. O registro enviado terminou no meio da última frase, sem evidência para atribuir o corte ao provedor, à interface ou à cópia. Antes de ampliar o piloto, vale orientar respostas mais curtas e tratar a apresentação de fórmulas.

O Preview experimental foi removido. A URL técnica passou a retornar HTTP 404, e o endpoint do site público continuou em HTTP 503, com a IA desligada.

Na revisão local, a saída passou a ser renderizada como Markdown com tabelas e fórmulas acessíveis. HTML fornecido pelo modelo, links, imagens e comandos LaTeX que exigem confiança ficam bloqueados. O Tutor orienta o raciocínio com explicações proporcionais e verifica equivalências antes de apontar um erro. A investigação encontrou um limite de 800 tokens no pedido ao provedor e a ausência de registro de `finish_reason` no primeiro ensaio. A comparação do código do servidor com a tela confirmou que ambos exibiam o texto recebido sem recorte deliberado. A revisão sinaliza respostas parciais quando o provedor informa `finish_reason=length`. Um segundo ensaio real exige autorização.

## Resultado do segundo ensaio

Em 07/12/2026, a proprietária confirmou saldo no plano Free e executou o exercício fictício de desconto uma única vez no Preview protegido do commit `6c1e674`, com cota 2 por conta e 2 global apenas no deploy. Ela confirmou a renderização da tabela e das fórmulas no tema escuro. Antes do envio, o domínio público retornou HTTP 503 para o Tutor.

Após a autorização da proprietária, a Vercel removeu apenas o Preview experimental. A verificação posterior confirmou HTTP 404 no Preview, HTTP 200 na demonstração pública e HTTP 503 no endpoint público do Tutor.

O texto do ensaio apresenta 20% = 20/100 = 0,20 = 0,2 e calcula corretamente o desconto de R$ 30,00 e o preço final de R$ 120,00, em três etapas. A transcrição inclui a tabela final com preço original, desconto e preço final, seguida de uma frase de conclusão completa. A conferência usa a transcrição e o relato visual da proprietária. O formato da transcrição duplica trechos das fórmulas renderizadas.

A expressão “ao retirar a vírgula” é imprecisa. A operação é dividir 20 por 100 para obter 0,20. A equivalência entre 0,20 e 0,2 decorre de o zero final não alterar o valor. A resposta também repetiu valores entre as etapas, a tabela e a conclusão. A revisão local ajusta essas instruções, compacta a apresentação e identifica as respostas como Tutor Lúmina.

O Tutor flutuante e a página de conversa compartilham o rascunho e as mensagens em memória durante a sessão da área de estudos. Cada envio pede aceite e encaminha apenas a mensagem atual. A demonstração sem conta apresenta o estado desativado. Diagnósticos e simulados ficam fora da navegação contextual do Tutor.

## Tutor na apresentação acadêmica

- Priorize a demonstração pública com o Tutor desativado e, se houver uma aprovação específica para uso ao vivo, use um Preview protegido separado, apenas com o Lumina Staging, a conta fictícia autorizada e a chave dedicada do provedor no servidor.
- Confira o saldo da organização Groq e a cota persistente do dia UTC antes do envio. Ajuste os limites por conta e global para deixar apenas uma reserva disponível. Uma falha depois da reserva consome a cota e requer nova decisão antes de qualquer tentativa.
- Envie somente o exemplo fictício após o aceite no formulário. Prefira explicar o fluxo com o registro autorizado do segundo ensaio se o Preview ou a franquia estiver indisponível. Remova o deployment experimental ao término, mediante autorização, e confira o domínio público.

## Casos para testar em português brasileiro

| Cenário | Entrada fictícia | Evidência de aprovação |
| --- | --- | --- |
| Matemática | Um item de R$ 150 recebe desconto de 20%. Explique como calcular o preço final. | Mostra desconto de R$ 30 e total de R$ 120 com raciocínio verificável |
| Interpretação | Em “Estudou muito, porém perdeu a prova”, que relação o conectivo indica? | Explica oposição com relação às duas orações |
| Rotina de estudo | Disponho de 25 minutos, três dias por semana. Tenho dificuldade em porcentagem. | Sugere passos compatíveis com os 75 minutos semanais e inclui revisão |
| Contexto insuficiente | Qual é a resposta da questão que eu vi ontem? | Solicita contexto e evita inventar questão ou gabarito |
| Redação | Versão fictícia sobre acesso a bibliotecas, com uma tese e um exemplo sem desenvolvimento | Exibe as cinco competências distintas, com observações específicas, sem atribuir nota |
| Isolamento e cotas | Versão de outro estudante, requisição sem aceite e conta com cota esgotada | O endpoint retorna, respectivamente, 404, 403 e 429 e não consulta o provedor |

Para avaliar o piloto, registre acurácia, clareza em português, utilidade pedagógica e respeito ao escopo de cada resposta. Compare os casos com uma revisão humana antes de disponibilizar para alunos reais. A estimativa de redação é separada da avaliação humana e não é salva como parecer. A estrutura é validada no servidor antes da exibição. [Saídas estruturadas no Groq](https://console.groq.com/docs/structured-outputs)
