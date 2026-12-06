# AGENTS.md — Lúmina

O OpenAI Codex é o agente principal de desenvolvimento, revisão, testes e manutenção da Lúmina. Estas instruções se aplicam a todo o repositório e complementam as [instruções do GitHub Copilot](.github/copilot-instructions.md).

## Referências e escopo

- Use o [PRD](docs/PRD.md) para requisitos, critérios de aceitação e escopo do MVP. Siga a [arquitetura](docs/arquitetura.md) e a [identidade visual](docs/identidade-visual.md) nas decisões de implementação.
- Consulte o [README](README.md) para orientação geral e a [revisão de segurança](SECURITY-REVIEW.md) como registro histórico. Confira o estado real no código, nas migrações e nos testes. Se houver divergência, registre-a e solicite uma decisão quando ela afetar requisitos ou arquitetura.
- Trabalhe em etapas pequenas e verificáveis. Tome decisões técnicas rotineiras dentro do escopo autorizado. Peça aprovação explícita para decisões importantes de produto, mudanças de arquitetura ou de stack, novas dependências, operações destrutivas e intervenções em produção ou em serviços remotos do projeto. Enquanto aguarda, avance nas partes independentes do trabalho.
- Mantenha pendentes os critérios pedagógicos ainda em aberto, incluindo os limiares de domínio e as regras de nivelamento. Preserve a progressão baseada em domínio demonstrado.

## Código e experiência do estudante

- Separe interface, regras de aplicação, serviços e dados. Use TypeScript com tipos claros, reaproveite componentes e regras existentes e introduza abstrações quando houver necessidade concreta. Preserve os contratos usados por outros fluxos.
- Siga a paleta, a tipografia e os componentes da identidade visual. Mantenha consistência entre ENEM e Concursos e use linguagem clara e acolhedora. Preveja estados de carregamento, vazio, sucesso e erro quando pertinentes ao fluxo.
- Verifique semântica, rótulos, navegação por teclado, foco visível, contraste, alvos de toque e legibilidade. Comunique estados também por texto ou outros sinais além da cor. Confira a interface em celular, tablet e desktop e nos temas disponíveis.

## Segurança e dados

- Use Supabase Auth e aplique autorização no servidor e no banco. Valide entradas em uma camada confiável. Preserve a separação entre estudantes e administradores, o menor privilégio e o isolamento por RLS. Revise permissões da API, de funções e do Storage ao alterar um fluxo.
- Em funções `SECURITY DEFINER`, fixe o `search_path`, qualifique os objetos e conceda execução apenas aos papéis necessários. Valide identidade, propriedade e estado nas operações privilegiadas.
- Mantenha credenciais, chaves privilegiadas e chamadas a provedores de IA no servidor. Documente variáveis com nomes e exemplos fictícios. Minimize dados pessoais conforme a LGPD e mantenha segredos e dados pessoais fora do repositório, dos logs e das saídas de testes.
- Preserve o feedback imediato da prática e o isolamento de questões reservadas. Atribuição, validação das respostas, correção e conclusão do diagnóstico pertencem ao banco e aos serviços autorizados. Preserve a revisão editorial, a integridade das questões publicadas e a proteção contra gravações concorrentes. Mantenha gabaritos e resultados de diagnóstico privados até decisão aprovada sobre divulgação.

## Testes, revisão e entrega

- Antes de editar, confira `git status` e as diferenças relevantes. Preserve alterações locais preexistentes e evite reformatação fora do escopo. Faça commits e pushes apenas quando autorizados. Preserve migrações já aplicadas e use migrações subsequentes para corrigi-las.
- Faça revisão crítica do próprio diff. Confira critérios de aceitação, efeitos sobre fluxos existentes, falhas parciais, permissões e concorrência quando aplicáveis. Execute as verificações existentes e acrescente testes de regressão proporcionais ao risco. Valide mudanças de banco em ambiente descartável, com papéis distintos e casos de acesso permitido e negado.
- Atualize a documentação quando autorizado para registrar mudanças de comportamento, contratos ou procedimentos. Mantenha cada regra no documento de referência e registre decisões pendentes sem tratá-las como requisitos.
- Comunique-se em português brasileiro. Relate alterações, decisões, comandos ou testes efetivamente executados e seus resultados, validações pendentes e riscos. Declare uma entrega concluída, segura ou pronta para produção somente com evidências compatíveis. Uma análise estática comprova apenas o que foi inspecionado.
