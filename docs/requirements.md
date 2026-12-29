# Habitat — Requirements

- **Status:** fundação aprovada por Eduardo em 25/12/2026.
- **Conceito e escopo:** `docs/concept-and-v1.md` *(nota: no turno anterior foi sugerido `docs/conceito-e-v1.md`; padronize o nome antes do PR).*

## Requisitos funcionais da v1

| ID | Requisito | Papel | Prioridade |
| --- | --- | --- | --- |
| RF-01 | Autenticação por credenciais e controle de acesso por papel (professora, aluno, responsável) | Todos | Alta |
| RF-02 | Agendamento de aulas (criar, consultar, remarcar, cancelar) com confirmação explícita, sem ação autônoma oculta | Professora, aluno, responsável | Alta |
| RF-03 | Publicação e listagem de materiais didáticos vinculados a aula/turma | Professora para aluno | Alta |
| RF-04 | Envio de atividades do aluno para análise, com status e feedback | Aluno para professora | Alta |
| RF-05 | Assistente de estudos ancorado nos materiais publicados, com citação e recusa fora do escopo, orientação antes de resposta pronta | Aluno | Alta |
| RF-06 | Painel resumido de acompanhamento: aulas, pendências e lacunas básicas | Responsável | Média |
| RF-07 | Telemetria básica de IA por chamada: provedor, modelo, latência, tokens, custo, erro | Sistema e professora | Média |
| RF-08 | Comunicação persistente em mensagens entre professora, aluno e responsável vinculado, com anexos privados | Professora, aluno e responsável | Alta |

**Fora da v1:** automação autônoma IA-para-IA, banco adaptativo de provas, dashboards analíticos profundos e aplicativo nativo pesado.

## Requisitos não funcionais

| ID | Requisito | Critério |
| --- | --- | --- |
| RNF-01 | Usabilidade e baixa fricção | Fluxos principais em poucos passos, rótulos sem jargão, erro acionável |
| RNF-02 | Responsividade | Celular e desktop desde o início, React + Vite + TypeScript + Tailwind, base PWA |
| RNF-03 | Segurança | Cookie seguro por ambiente, sem fallback de segredo em produção, CSRF explícito, store persistente, validação de upload, autorização por recurso |
| RNF-04 | Disponibilidade e fallback | Falha da IA não derruba agenda, leitura de materiais nem envio de atividades |
| RNF-05 | Dados e integridade | Migrations versionadas, FKs, índices, backup e restauração testados, cuidado com dados de menores |
| RNF-06 | Testabilidade | `npm test` sem segredo externo, evals de IA com fixtures versionadas |
| RNF-07 | Observabilidade e custo | Logs estruturados, health check de dependências, teto de custo de IA de R$ 30/mês com alerta |

## Metodologia
Kanban orientado a fluxo, uma frente ativa por vez, ciclos curtos de revisão de evidência. Definição de pronto mínima: código em branch `feature/<description>`, teste ou evidência real anexada, nenhum segredo ou dado sensível exposto e documentação atualizada quando mudar contrato ou arquitetura.

## Ferramentas neste contexto
- **GitHub Issues e Projects:** ferramenta oficial de rastreio — cada requisito vira critério de aceite na issue da frente correspondente, em inglês e sem numeração no título, com o ID do requisito citado no corpo.
- **Mermaid:** desenha o relacionamento entre requisitos, papéis e fluxos dentro deste documento e dos diagramas em `docs/diagrams/`.
- **StrictDoc e Doorstop:** requisitos como código com rastreabilidade formal até código e teste, ficam de reserva — só entram se a matriz de rastreio manual deixar de dar conta (para 14 requisitos, seria cerimônia sem retorno).

## Rastreabilidade inicial
Estado conferido no inventário do repositório em 25/12/2026.

| ID | Estado no código | Frente que resolve |
| --- | --- | --- |
| RF-01 | Parcial, falta papel do responsável | Backend security hardening |
| RF-02 | Parcial, falta remarcar | JSON API and automated tests |
| RF-03 | Parcial, vínculo por área/aluno | JSON API and automated tests |
| RF-04 | Existe | Web frontend with React |
| RF-05 | Parcial, sem dica antes da resposta e sem teste real | AI providers, prompts and evals |
| RF-06 | Ausente | Web frontend with React |
| RF-07 | Ausente | AI providers, prompts and evals |
| RF-08 | Parcial, API e armazenamento; interface React pendente | JSON API and automated tests |
| RNF-01 | Parcial | Web frontend with React |
| RNF-02 | Parcial, EJS responsivo | Web frontend with React |
| RNF-03 | Parcial | Backend security hardening |
| RNF-04 | Parcial | AI providers, prompts and evals |
| RNF-05 | Parcial, sem migrations e backup | Database migrations and backup |
| RNF-06 | Ausente | JSON API and automated tests |
| RNF-07 | Ausente | Deploy pipeline and operations |