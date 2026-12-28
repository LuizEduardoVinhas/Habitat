# Divergências do modelo de banco

## Escopo conferido

Foram comparados os modelos Sequelize em `src/models`, a criação da tabela vetorial em `src/services/ragServices.js` e o diagrama `docs/diagrams/er-atual.md`.

## Divergências encontradas

1. **ER usa tipos inteiros para identificadores; código usa UUID.** O diagrama representa `int` em várias entidades, enquanto os modelos Sequelize usam `DataTypes.UUID` e o SQL vetorial usa `UUID` nas FKs.
2. **ER nomeia horários de agendamento como `starts_at`/`ends_at`; código usa `start_time`/`end_time`.** O ER atual também não mostra `notes`.
3. **ER não inclui `sessions` nem `guardian_students`.** Ambas são tabelas criadas pelo código; `guardian_students` é criada pelos modelos Sequelize e `sessions` pelo modelo usado pelo store de sessão.
4. **ER omite a associação entre responsáveis e alunos por `guardian_students`.** Os modelos `User` e `GuardianStudent` criam uma relação muitos-para-muitos entre usuários.
5. **ER não representa os timestamps das tabelas Sequelize.** O diagrama não mostra `createdAt`/`updatedAt` (ou `created_at`/`updated_at` em `guardian_students`), campos criados pelo Sequelize.
6. **ER da tabela vetorial é incompleta e usa tipo incorreto para embedding.** O diagrama representa `embedding` como `string`, enquanto o SQL cria `embedding VECTOR(1536) NOT NULL`; também não mostra `title`, `content`, `created_at` nem a obrigatoriedade/nullable das FKs.
7. **ER não mostra todas as colunas de `profiles`.** O código inclui `phone`, `guardian_relationship` e `special_needs_notes`, além dos campos de responsável mostrados parcialmente no diagrama.
8. **ER não mostra várias colunas operacionais atuais.** Exemplos: campos RAG de `materials` (`rag_status`, `rag_error`, `rag_chunks`), metadados de arquivo e revisão de `submissions`, e `sessions`.
9. **ER representa o relacionamento RAG como três entidades únicas, mas não explicita opcionalidade.** No SQL vetorial, `target_student_id` é nullable; `material_id` e `subject_area_id` são obrigatórios.
10. **ER não diferencia os dois papéis de usuário em `submissions`.** `submissions.student_id` e `submissions.teacher_id` aparecem no diagrama, mas sem apresentar claramente os dois relacionamentos distintos a `users`.
11. **Cardinalidade de `appointments.student_id` no ER parece obrigatória.** O diagrama representa usuário associado a agendamentos, mas o atributo está nullable no modelo Sequelize.

Nenhuma divergência foi corrigida neste documento de fonte ou nos diagramas/código da aplicação.

## Tabelas incluídas no DBML

- `users`
- `profiles`
- `subject_areas`
- `appointments`
- `research_blocks`
- `materials`
- `submissions`
- `sessions`
- `guardian_students`
- `rag_document_chunks`
