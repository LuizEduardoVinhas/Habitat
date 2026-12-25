# Habitat — Project Rules

Regras que valem para humano e IA neste repositório. Fundação, 25/12/2026.

Conceito em `docs/concept-and-v1.md`, requisitos em `docs/requirements.md`.

## Produto

- Plataforma de apoio a aulas particulares para 10 a 15 alunos de 7 a 15 anos e seus responsáveis. Web responsiva/PWA primeiro, app mobile depois reaproveitando a base React.
- Solidez antes de sofisticação: fluxo principal nunca depende da IA, erro sempre diz o próximo passo, nada crítico acontece em silêncio por agente autônomo.
- Dado de menor exige controle de acesso e cuidado de retenção mesmo em validação. Material direcionado a um aluno nunca fica público por URL.

## Processo

- Kanban, uma frente ativa por vez. Cada frente tem issue com objetivo, requisitos cobertos, critério de aceite e evidência.
- Ciclo de cada frente: objetivo, critério antes de codar, implementação, validação executada, revisão contra o critério, registro, PR com evidência. Sem evidência, não é PASS.
- Ferramenta nova só com gargalo nomeado, com explicação de como aplicar e como utilizar. Automação acelera conferência, não substitui decisão.

## Git e GitHub

- GitFlow: `main` estável, `develop` integração, `feature/<description>` por frente. PR para `develop`; `main` só com aprovação de Eduardo.
- Fluxo no GitHub em inglês e sem numeração: issue, branch, commit e PR. Título e nome de arquivo em inglês, conteúdo dos documentos em português.
- Commit pequeno por frente, mensagem descritiva. Salvar o arquivo antes de commitar e conferir o tamanho; arquivo vazio não entra.
- Segredo nunca no repositório: `.env` fora do Git, `.env.example` só com valores de exemplo, sem e-mail, chave ou senha reais.

## Código

- Stack atual: Express, Sequelize, PostgreSQL com pgvector, LangChain. Front da v1: React + Vite + TypeScript + Tailwind.
- Autenticação e autorização por papel em toda rota protegida, incluindo download de arquivo. CSRF explícito em rota que altera estado.
- Schema só por migration versionada. Nada de coluna ad hoc na inicialização.
- `npm test` verde sem segredo externo é condição de PR quando a frente tocar comportamento.
- IA: provedor desacoplado, híbrido Ollama local e provedor pago decidido por eval, prompt versionado, citação e recusa fora do escopo, telemetria de custo e latência por chamada. Teto de custo de R$ 30/mês com alerta.

## Documentação

- Diagrama em Mermaid dentro de `docs/diagrams/`, atualizado no mesmo PR que muda o que ele desenha. Diagrama desatualizado é bug de documentação.
- Requisito novo ou alterado entra em `docs/requirements.md` com a matriz de rastreabilidade atualizada.
- README honesto: como rodar, estado real do projeto e links dos documentos.