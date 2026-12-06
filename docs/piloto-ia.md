# Piloto do tutor educacional

O candidato é **GroqCloud com `openai/gpt-oss-120b`**. A tabela de modelos o lista como disponível e os limites gratuitos publicados por organização são 30 requisições por minuto, 1.000 por dia, 8.000 tokens por minuto e 200.000 por dia. Confirme os limites da conta e as tarifas no painel. A documentação oficial apresenta valores diferentes na página do modelo e na tabela consolidada. [Modelos e tarifas](https://console.groq.com/docs/models) · [Limites](https://console.groq.com/docs/rate-limits) · [Ficha do modelo](https://console.groq.com/docs/model/openai/gpt-oss-120b)

## Ativação controlada

1. Depois da aprovação, escolha uma organização Groq sem cobrança habilitada e confira os limites. Ative Zero Data Retention para inferência, quando disponível na conta. O provedor informa que retém metadados de uso. O conteúdo eventualmente retido fica nos Estados Unidos. [Tratamento de dados](https://console.groq.com/docs/your-data)
2. No ambiente de **Preview** da Vercel, configure `GROQ_API_KEY`, `LUMINA_SUPABASE_SECRET_KEY`, `LUMINA_SUPABASE_PUBLISHABLE_KEY` e `LUMINA_SUPABASE_URL` no servidor. Use somente o Lumina Staging. As chaves privilegiadas ficam fora de variáveis `VITE_*`.
3. Configure os limites diários `LUMINA_AI_ACCOUNT_LIMIT` e `LUMINA_AI_GLOBAL_LIMIT`. Para o piloto, proponho duas solicitações por conta e 20 no total por dia. A reserva global e por estudante é feita antes da chamada. Uma falha do provedor consome a reserva para limitar novas tentativas.
4. Depois que as migrações incrementais estiverem validadas e aprovadas no Staging, habilite `LUMINA_AI_ENABLED=true` no servidor e `VITE_STAGING_AI_READY=true` no frontend de Preview. Use contas de teste e dados fictícios. Para interromper o piloto, desabilite primeiro a variável do servidor.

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
