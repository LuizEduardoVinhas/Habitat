```mermaid
flowchart LR
    subgraph Roles["Papéis e atores"]
        Teacher["Professora"]
        Student["Aluno"]
        Guardian["Responsável"]
        System["Sistema"]
    end

    subgraph FR["Requisitos funcionais (v1)"]
        RF01["RF-01 Auth e papéis<br/>Parcial"]
        RF02["RF-02 Agendamento<br/>Parcial"]
        RF03["RF-03 Materiais<br/>Parcial"]
        RF04["RF-04 Atividades<br/>Existe"]
        RF05["RF-05 Assistente IA<br/>Parcial"]
        RF06["RF-06 Painel responsável<br/>Ausente"]
        RF07["RF-07 Telemetria IA<br/>Ausente"]
        RF08["RF-08 Conversas<br/>Parcial"]
    end

    subgraph NFR["Requisitos não funcionais"]
        RNF01["RNF-01 Usabilidade<br/>Parcial"]
        RNF02["RNF-02 Responsividade<br/>Parcial"]
        RNF03["RNF-03 Segurança<br/>Parcial"]
        RNF04["RNF-04 Fallback IA<br/>Parcial"]
        RNF05["RNF-05 DB e backup<br/>Parcial"]
        RNF06["RNF-06 Testabilidade<br/>Ausente"]
        RNF07["RNF-07 Observabilidade e custo<br/>Ausente"]
    end

    subgraph Workstreams["Frentes que resolvem"]
        SEC["Backend security hardening"]
        API["JSON API and automated tests"]
        WEB["Web frontend with React"]
        AI["AI providers, prompts and evals"]
        DB["Database migrations and backup"]
        OPS["Deploy pipeline and operations"]
    end

    Teacher --> RF01
    Teacher --> RF02
    Teacher --> RF03
    Teacher --> RF04
    Teacher --> RF07
    Teacher --> RF08
    Student --> RF01
    Student --> RF02
    Student --> RF03
    Student --> RF04
    Student --> RF05
    Student --> RF08
    Guardian --> RF01
    Guardian --> RF02
    Guardian --> RF06
    Guardian --> RF08
    System --> RF07

    RF01 --> SEC
    RNF03 --> SEC

    RF02 --> API
    RF03 --> API
    RNF06 --> API

    RF04 --> WEB
    RF08 --> API
    RF08 --> WEB
    RF06 --> WEB
    RNF01 --> WEB
    RNF02 --> WEB

    RF05 --> AI
    RNF04 --> AI

    RNF05 --> DB
    RNF07 --> OPS

    classDef exists fill:#1b4332,stroke:#52b788,color:#fff
    classDef partial fill:#5c4d16,stroke:#f4d35e,color:#fff
    classDef missing fill:#4a192c,stroke:#e07a5f,color:#fff
    classDef active fill:#2d1b4e,stroke:#b5838d,stroke-width:3px,color:#fff

    class RF04 exists
    class RF01,RF02,RF03,RF05,RF08,RNF01,RNF02,RNF03,RNF04,RNF05 partial
    class RF06,RF07,RNF06,RNF07 missing
    class SEC active
```