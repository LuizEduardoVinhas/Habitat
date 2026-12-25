# ER atual do Habitat

```mermaid
erDiagram
    USERS ||--|| PROFILES : has
    USERS ||--o{ APPOINTMENTS : books
    USERS ||--o{ RESEARCH_BLOCKS : blocks
    USERS ||--o{ MATERIALS : targeted_by
    USERS ||--o{ SUBMISSIONS : sends
    SUBJECT_AREAS ||--o{ APPOINTMENTS : classifies
    SUBJECT_AREAS ||--o{ MATERIALS : classifies
    MATERIALS ||--o{ RAG_DOCUMENT_CHUNKS : split_into
    SUBJECT_AREAS ||--o{ RAG_DOCUMENT_CHUNKS : scopes
    USERS ||--o{ RAG_DOCUMENT_CHUNKS : restricted_to

    USERS {
        int id PK
        string email UK
        string password
        string role
    }
    PROFILES {
        int id PK
        int user_id FK
        string full_name
        string guardian_name
        string guardian_phone
    }
    APPOINTMENTS {
        int id PK
        int student_id FK
        int subject_area_id FK
        datetime starts_at
        datetime ends_at
        string status
    }
    RESEARCH_BLOCKS {
        uuid id PK
        uuid teacher_id FK
        datetime start_time
        datetime end_time
        string reason
    }
    MATERIALS {
        int id PK
        int subject_area_id FK
        int target_student_id FK
        string title
        string file_url
        string rag_status
    }
    SUBMISSIONS {
        int id PK
        int student_id FK
        int teacher_id FK
        string status
        string teacher_response
    }
    RAG_DOCUMENT_CHUNKS {
        int id PK
        int material_id FK
        int subject_area_id FK
        int target_student_id FK
        int page_number
        string embedding
    }
```