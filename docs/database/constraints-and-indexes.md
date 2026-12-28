# Restrições e índices de banco

## Estado anterior

No PostgreSQL atual já existiam as FKs principais, as unicidades de `users.email`, `profiles.user_id`, `subject_areas.code`, `subject_areas.name` e a chave primária composta de `guardian_students (guardian_id, student_id)`. Os índices solicitados novos não existiam:

- `materials(subject_area_id)`
- `materials(target_student_id)`
- `appointments(student_id)`
- `appointments(start_time)`
- `submissions(student_id)`
- `sessions(expires_at)`

Já existiam índices vetoriais/RAG e índices primários/únicos gerados pelas constraints.

## Migration adicionada

A migration `20261229000000-add-database-constraints-and-indexes.cjs` garante os comportamentos de exclusão definidos abaixo e cria os índices ausentes com `IF NOT EXISTS`.

Decisões de exclusão:

- Perfil e usuário: excluir usuário exclui o perfil (`CASCADE`).
- Agendamento → aluno: excluir aluno torna `student_id` nulo (`SET NULL`), pois agendamentos podem existir sem aluno.
- Agendamento/material → área: área não é excluída enquanto houver dependências (`RESTRICT`).
- Bloco de pesquisa → professora: excluir professora exclui seus blocos (`CASCADE`).
- Material → aluno alvo: excluir aluno torna o destino nulo (`SET NULL`).
- Envio → aluno: excluir aluno exclui seus envios (`CASCADE`).
- Envio → professora: excluir professora torna `teacher_id` nulo (`SET NULL`).
- Vínculo responsável-aluno: excluir qualquer usuário remove seus vínculos (`CASCADE`).
- Trechos RAG mantêm `CASCADE` em material, área e aluno conforme a migration inicial.

Essas decisões refletem o modelo atual e foram representadas no DBML.

## Evidência da validação

- Migration aplicada no PostgreSQL atual e reexecução limpa (`No migrations were executed`).
- Banco novo: as duas migrations foram aplicadas do zero; a reexecução ficou limpa.
- Índices confirmados: `materials_subject_area_id_idx`, `materials_target_student_id_idx`, `appointments_student_id_idx`, `appointments_start_time_idx`, `submissions_student_id_idx` e `sessions_expires_at_idx`.
- Vínculo responsável-aluno duplicado rejeitado pelo banco:
  `duplicate key value violates unique constraint "guardian_students_pkey"`.
- Material com área inexistente rejeitado:
  `violates foreign key constraint "materials_subject_area_id_fkey"`; a área não existe em `subject_areas`.
- Usuário com e-mail repetido rejeitado:
  `duplicate key value violates unique constraint "users_email_key"`.
- Smoke posterior à migration: `/health`, login e painel da professora, login e painel do aluno retornaram `200`; upload retornou `201` e download do material recém-publicado retornou `200`.
- Upload posterior à migration criou o material; a indexação RAG falhou por credencial inválida do provedor configurado no ambiente de teste, sem impedir a publicação/download.
