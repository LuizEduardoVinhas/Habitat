```mermaid
flowchart LR
    RF01[RF-01 Access by role] --> SEC[Backend security]
    RNF03[RNF-03 Security] --> SEC

    RF02[RF-02 Scheduling] --> API[JSON API and tests]
    RF03[RF-03 Materials link] --> API
    RNF06[RNF-06 Testability] --> API

    RF04[RF-04 Submissions] --> WEB[Web frontend]
    RF06[RF-06 Guardian panel] --> WEB
    RNF01[RNF-01 Usability] --> WEB
    RNF02[RNF-02 Responsiveness] --> WEB

    RF05[RF-05 Study assistant] --> AI[AI providers and evals]
    RNF04[RNF-04 Fallback] --> AI

    RF07[RF-07 AI telemetry] --> OPS[Deploy and operations]
    RNF05[RNF-05 DB and backup] --> DB[DB migrations and backup]
    RNF07[RNF-07 Observability and cost] --> OPS

    style SEC stroke-width:3px
```