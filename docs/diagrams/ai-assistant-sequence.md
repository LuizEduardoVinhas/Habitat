# AI Assistant Sequence

Fluxo do assistente de estudos, requisito RF-05, com recusa fora do escopo e telemetria do RF-07.

```mermaid
sequenceDiagram
    actor Student
    participant Web
    participant API
    participant RAG as Vector search
    participant AI as AI provider
    participant Log as Telemetry

    Student->>Web: faz uma pergunta
    Web->>API: envia pergunta com sessão
    API->>RAG: busca nos materiais publicados do aluno
    RAG-->>API: trechos com fonte e página
    alt nenhum trecho acima do limite
        API-->>Web: recusa fora do escopo, sem chamar o modelo
    else trecho encontrado
        API->>AI: prompt com contexto e regra de orientar antes da resposta
        AI-->>API: resposta com citação
        API->>Log: provedor, modelo, latência, tokens, custo, erro
        API-->>Web: resposta com fonte
    end
    Web-->>Student: orientação com citação
```