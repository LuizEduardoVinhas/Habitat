# Submission and Appointment States

Ciclo de vida do envio de atividade, RF-04, e do agendamento, RF-02, conforme os estados que já existem no código.

```mermaid
stateDiagram-v2
    state "Submission" as SUB {
        [*] --> PENDING: aluno envia
        PENDING --> REVIEWED: professora avalia e responde
        REVIEWED --> [*]
    }
    state "Appointment" as APP {
        [*] --> PENDING_APPT: pedido criado
        PENDING_APPT --> CONFIRMED: professora confirma
        PENDING_APPT --> CANCELLED: recusa ou cancelamento
        CONFIRMED --> CANCELLED: cancelamento com aviso
        CONFIRMED --> [*]: aula realizada
        CANCELLED --> [*]
    }
```