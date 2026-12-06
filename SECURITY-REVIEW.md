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

## Consolidação dos controles do banco

As contagens e conclusões acima correspondem à revisão estática de 5 de dezembro. O [inventário físico atual](docs/arquitetura.md#6-banco-de-dados) acompanha as cinco migrações iniciais com 22 tabelas e suas políticas, funções e gatilhos.

| Achado | Controle na revisão atual | Evidência esperada |
|---|---|---|
| O papel `authenticated` tinha `INSERT` e `UPDATE` de tabela em `public.profiles`, inclusive para `created_at`. A RLS só verificava o proprietário da linha. | Concessões por coluna permitem criar o perfil e alterar o nome. O banco define `created_at`. | SQL e API rejeitam datas fornecidas na criação ou atualização e confirmam o valor persistido e a edição legítima. |
| As permissões de leitura de `public.contents` e `public.questions` incluíam os UUIDs de autores e revisores nas linhas visíveis. | A leitura direta usa projeção por coluna. Os gatilhos mantêm os registros de autoria e revisão, e `get_catalog_audit` libera esses campos após a verificação administrativa no banco. | SQL e API bloqueiam projeção e uso dos campos reservados em consultas de estudantes. Administradores confirmam os valores pela RPC. Anônimo e `service_role` ficam sem acesso à função. |

As alterações mantêm o controle por linha, a fiscalização de publicação, o feedback imediato da prática e a proteção de questões reservadas e resultados do diagnóstico. Como as cinco migrações ainda estão pendentes em produção, as concessões foram ajustadas nos arquivos iniciais.

### Evidência da execução Testes de banco #6

A proprietária informou sucesso em `database-tests` (59 s) e `api-security-tests` (33 s), incluindo a inicialização da API, migrações e limpeza. O último commit publicado informado é `882210c`. A inspeção local desse commit confirmou `ON_ERROR_STOP` na suíte SQL, propagação das exceções dos executores Python e ausência de `continue-on-error` nas etapas de validação. A etapa da API roda os testes HTTP após a aplicação das migrações, e o executor de concorrência imprime `OK` após cada cenário concluído. Os trechos da execução #6 permanecem pendentes de conferência direta, incluindo o SHA do checkout.

Para comprovar a cobertura dessa execução, guardar os seguintes trechos dos logs, com dados fictícios e sem credenciais, JWTs ou corpos de requisição.

- Cabeçalho com número da execução, tentativa, SHA completo do checkout e estado de cada etapa, inclusive limpeza.
- Saída de `SHOW server_version`, identificação das cinco migrações em ordem, `ROLLBACK` da suíte SQL e os oito marcadores `OK` da concorrência, incluindo `1a` e `1b`.
- Evento `api_startup_result` com código zero e observações dos quatro serviços. Na etapa seguinte, `database_ready`, os cinco eventos `migration_apply`, `schema_reload` solicitado e concluído, e os três marcadores `OK` de Auth/perfis, catálogo/publicação e fronteiras de papel/RPC/resultado persistido. Incluir o evento `api_cleanup` com os dois códigos de saída iguais a zero.

### Validação e implantação pendentes

A execução #6 antecede as novas verificações de `created_at` e de privacidade editorial. A [regressão SQL](supabase/tests/diagnostic_security.sql) e os [testes HTTP](supabase/tests/api_security.py) ampliados precisam ser executados no ambiente descartável da revisão final, conforme o [procedimento no README](README.md#como-executar). A execução deve mostrar também os novos marcadores `OK` sobre o timestamp do perfil e os metadados editoriais.

Nenhuma migração inicial foi aplicada ao Supabase de produção. A revisão não estabelece uma nova política de retenção, acesso à revisão humana de redações, divulgação de resultados diagnósticos ou critérios de domínio. Validação no ambiente descartável e autorização para implantação são etapas distintas.
