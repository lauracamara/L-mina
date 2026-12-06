# Piloto do tutor educacional

O piloto aprovado usa **GroqCloud com `openai/gpt-oss-120b`**. A ativação e a primeira chamada continuam pendentes. A tabela gratuita consultada em 06/12/2026 lista, por organização, 30 requisições por minuto, 1.000 por dia, 8.000 tokens por minuto e 200.000 por dia. Confira a franquia efetiva no painel da conta antes do ensaio. [Modelos e tarifas](https://console.groq.com/docs/models) · [Limites](https://console.groq.com/docs/rate-limits)

## Ativação controlada

1. Depois da aprovação, escolha uma organização Groq sem cobrança habilitada e confira os limites. Ative Zero Data Retention para inferência, quando disponível na conta. O provedor informa que retém metadados de uso. O conteúdo eventualmente retido fica nos Estados Unidos. [Tratamento de dados](https://console.groq.com/docs/your-data)
2. Gere uma chave dedicada no painel da organização Groq aprovada. Salve `GROQ_API_KEY` e `LUMINA_SUPABASE_SECRET_KEY` como variáveis do tipo **Secret**, restritas à branch autorizada do ambiente **Preview** da Vercel. Configure também `LUMINA_SUPABASE_PUBLISHABLE_KEY` e `LUMINA_SUPABASE_URL` no servidor, usando exclusivamente o Lumina Staging. Mantenha a IA desativada até a autorização da chamada. [Chaves Groq](https://console.groq.com/keys) · [Variáveis Secret na Vercel](https://vercel.com/docs/environment-variables/sensitive-environment-variables)
3. Para o primeiro ensaio, configure `LUMINA_AI_PILOT_USER_IDS` com apenas o UUID da conta estudante fictícia autorizada no Staging. Uma lista ausente, vazia ou inválida impede a chamada. Use `LUMINA_AI_ACCOUNT_LIMIT=1` e `LUMINA_AI_GLOBAL_LIMIT=1` para limitar o ensaio a uma solicitação no dia. A reserva precede a chamada e uma falha do provedor a consome.
4. Após a autorização da primeira chamada, habilite `LUMINA_AI_ENABLED=true` no servidor e `VITE_STAGING_AI_READY=true` no frontend. Gere um novo deploy de Preview com essas variáveis. Entre com a conta autorizada, confirme o aceite no tutor e envie o exemplo de desconto da tabela. Confira a explicação e registre apenas o resultado fictício. Amplie as cotas somente para um ensaio posterior aprovado. Para encerrar o piloto, revogue a chave dedicada no GroqCloud, desative as duas variáveis e gere um novo deploy de Preview. A revogação também bloqueia chamadas ao Groq a partir de URLs antigas de deploy.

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
