# Scheduling Flow

Fluxo de agendamento, requisito RF-02, com confirmação explícita e nenhuma ação autônoma oculta.

```mermaid
flowchart TD
    A[Aluno ou responsável pede horário] --> B{Horário livre?}
    B -- Não --> C[Mostra horários livres próximos]
    C --> A
    B -- Sim --> D[Cria agendamento pendente]
    D --> E[Professora confirma ou recusa]
    E -- Recusa --> F[Agendamento cancelado e aviso enviado]
    E -- Confirma --> G[Agendamento confirmado e aviso enviado]
    G --> H{Precisa remarcar?}
    H -- Sim --> A
    H -- Não --> I[Aula realizada]
```