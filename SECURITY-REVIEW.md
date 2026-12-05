# Revisão estática de segurança das migrações

**Escopo:** arquivos em `supabase/migrations/`

**Data:** 2026-12-05

**Método:** revisão estática; nenhum SQL foi executado e nenhum banco remoto foi acessado.

## Achados

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟡 MEDIUM | `supabase/migrations/20261205195800_learning_paths_and_study_plans.sql` | 128-175 | Inicialmente, estudantes podiam declarar itens do cronograma concluídos e informar a data de conclusão. Corrigido: inserções e atualizações de estudantes ficam no estado planejado, e a permissão de atualização limita-se a campos de agendamento. | 9/10 |

## Verificação final

A revisão das alterações corrigidas não encontrou outras vulnerabilidades concretas nas migrações. RLS está ativado em todas as 19 tabelas criadas; gabaritos e tentativas são protegidos por políticas e operações controladas no banco; funções `SECURITY DEFINER` usam `search_path` vazio, nomes qualificados e permissões explícitas.

Esta revisão não substitui testes de políticas com usuários autenticados distintos nem a validação das migrações em um ambiente local antes de qualquer aplicação remota.
