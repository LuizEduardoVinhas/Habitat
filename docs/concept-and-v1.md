# Habitat — Concept, Product Principle and v1 Scope

- **Status:** fundação aprovada por Eduardo em 25/12/2026.
- **Repositório:** https://github.com/LuizEduardoVinhas/Habitat

## O que é o Habitat
Plataforma de apoio a aulas particulares, baseada no fluxo da professora Rhuanna, para substituir o WhatsApp como central de agendamentos, materiais, atividades, relatórios e acompanhamento.

- **Público inicial:** alunos de 7 a 15 anos (Recife, Paulista e Olinda) e seus responsáveis, pelo celular e pelo PC.
- **Escala da v1:** 10 a 15 alunos.
- **Papéis:**
  - **Professora:** organiza materiais, orientações, planejamentos e regras da IA.
  - **Aluno:** acessa conteúdos, envia atividades e gera dados de estudo.
  - **Responsável:** consulta leitura simples de progresso, lacunas e agendamentos.
- **Comportamento esperado da IA:** respostas ancoradas nos materiais publicados, orientação antes de resposta pronta, citação de fonte, recusa fora do escopo e registro de custo, latência e erro por chamada.

## Princípio de produto: solidez antes de sofisticação
Previsibilidade, clareza e funcionamento contínuo vêm antes de recurso avançado. O usuário muitas vezes chega sob pressão, como véspera de prova ou remarcação de última hora, então os fluxos principais levam poucos passos, os rótulos evitam jargão, o erro diz o próximo passo e nada crítico acontece em silêncio por agente autônomo. Toda alteração é explícita e confirmada.

## Escopo da v1

### Entra
- Autenticação e controle de acesso por papel (professora, aluno, responsável).
- Agendamento com confirmação explícita.
- Publicação de materiais e envio de atividades com feedback.
- Assistente de estudos restrito aos materiais publicados, com citação e recusa fora do escopo.
- Telemetria básica de IA: provedor, modelo, latência, tokens, custo, erro.

### Fica fora
- Automação autônoma IA-para-IA.
- Banco adaptativo de provas e dashboards analíticos profundos.
- Aplicativo nativo pesado: web responsiva/PWA primeiro, app mobile depois reaproveitando a base React.
- Múltiplos orquestradores em produção ao mesmo tempo.

## Números e restrições
- **Alunos:** 10 a 15.
- **Teto de custo de IA:** R$ 30/mês com alerta. Estratégia híbrida de provedor: Ollama local junto do provedor pago, decisão por evals.
- **Prazo estimado:** 11 a 14 semanas a partir de janeiro de 2027, v1 em uso entre o fim de março e meados de abril de 2027. Estimativa, não compromisso.
- **Privacidade:** dados de menores exigem controle de acesso e cuidado de retenção mesmo em ambiente de validação.

## Critério de v1 pronta
- Fluxos principais testados de ponta a ponta em local ou staging.
- Respostas do assistente com citação verificável em conjunto pequeno de exemplos, e recusa fora do escopo.
- Custo por consulta e falhas visíveis em log.