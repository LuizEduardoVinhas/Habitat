# ER atual do Habitat

```mermaid
erDiagram
    USERS ||--|| PROFILES : has
    USERS o|--o{ APPOINTMENTS : books
    USERS ||--o{ RESEARCH_BLOCKS : blocks
    USERS o|--o{ MATERIALS : targeted_by
    USERS ||--o{ SUBMISSIONS : sends
    USERS o|--o{ SUBMISSIONS : reviews
    USERS ||--o{ GUARDIAN_STUDENTS : guardian
    USERS ||--o{ GUARDIAN_STUDENTS : student
    SUBJECT_AREAS ||--o{ APPOINTMENTS : classifies
    SUBJECT_AREAS ||--o{ MATERIALS : classifies
    MATERIALS ||--o{ RAG_DOCUMENT_CHUNKS : split_into
    SUBJECT_AREAS ||--o{ RAG_DOCUMENT_CHUNKS : scopes
    USERS o|--o{ RAG_DOCUMENT_CHUNKS : restricted_to
    USERS ||--o{ CONVERSATIONS : student
    USERS ||--o{ CONVERSATIONS : teacher
    CONVERSATIONS ||--|{ CONVERSATION_PARTICIPANTS : includes
    USERS ||--o{ CONVERSATION_PARTICIPANTS : participates
    CONVERSATIONS ||--o{ CONVERSATION_MESSAGES : contains
    USERS ||--o{ CONVERSATION_MESSAGES : sends
    CONVERSATION_MESSAGES ||--o| CONVERSATION_ATTACHMENTS : attaches

    SUBJECT_AREAS {
        uuid id PK
        varchar code UK
        varchar name UK
        varchar color_hex
    }
    SESSIONS {
        varchar sid PK
        text data
        timestamptz expires_at
    }
    USERS {
        uuid id PK
        varchar email UK
        varchar password
        enum role
    }
    PROFILES {
        uuid id PK
        uuid user_id FK,UK
        varchar full_name
        varchar guardian_name
        varchar guardian_phone
    }
    APPOINTMENTS {
        uuid id PK
        uuid student_id FK
        uuid subject_area_id FK
        timestamptz start_time
        timestamptz end_time
        enum status
    }
    RESEARCH_BLOCKS {
        uuid id PK
        uuid teacher_id FK
        timestamptz start_time
        timestamptz end_time
        varchar reason
    }
    MATERIALS {
        uuid id PK
        uuid subject_area_id FK
        uuid target_student_id FK
        varchar title
        varchar file_url
        varchar rag_status
    }
    SUBMISSIONS {
        uuid id PK
        uuid student_id FK
        uuid teacher_id FK
        enum status
        text teacher_response
    }
    RAG_DOCUMENT_CHUNKS {
        bigint id PK
        uuid material_id FK
        uuid subject_area_id FK
        uuid target_student_id FK
        integer page_number
        vector embedding
    }
    GUARDIAN_STUDENTS {
        uuid guardian_id PK,FK
        uuid student_id PK,FK
        timestamptz created_at
    }
    CONVERSATIONS {
        uuid id PK
        uuid student_id FK
        uuid teacher_id FK
        timestamptz created_at
        timestamptz updated_at
    }
    CONVERSATION_PARTICIPANTS {
        uuid conversation_id PK,FK
        uuid user_id PK,FK
        varchar role
    }
    CONVERSATION_MESSAGES {
        uuid id PK
        uuid conversation_id FK
        uuid sender_id FK
        text body
        timestamptz created_at
    }
    CONVERSATION_ATTACHMENTS {
        uuid id PK
        uuid message_id FK,UK
        varchar storage_name UK
        varchar original_filename
        varchar mime_type
        integer size_bytes
    }
```