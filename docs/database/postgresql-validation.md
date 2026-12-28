# Validação PostgreSQL local com pgvector

## Comandos e finalidade

- `docker compose up -d postgres`: cria/inicia o PostgreSQL pgvector em segundo plano e reutiliza o volume nomeado.
- `docker compose ps postgres`: confirma o estado e a publicação de porta do contêiner.
- `npm run db:migrate`: aplica as migrations versionadas ao banco apontado por `DATABASE_URL`.
- `npm start`: inicia o Habitat sobre o PostgreSQL migrado.
- `npm run teacher:create`: cria interativamente uma conta da professora com senha definida no terminal.
- `npm run seed:development`: cria uma conta explícita de desenvolvimento a partir de variáveis locais; foi usado nesta validação para uma professora adicional.

## Evidência executada

Docker Desktop estava instalado fora do `PATH`, mas seu daemon respondeu. O PostgreSQL local do Windows ocupava a porta padrão 5432; o ambiente foi validado com `POSTGRES_PORT=15432`, porta não reservada no Windows e no mesmo endereço usado por `DATABASE_URL`.

- `docker compose up -d postgres`: contêiner `pgvector/pgvector:pg16` iniciado.
- `docker compose ps postgres`: contêiner em estado `Up`.
- `npm run db:migrate`: migration `20261228172000-create-habitat-schema` aplicada.
- Reexecução de `npm run db:migrate`: banco já atualizado, sem migrations pendentes.
- `npm start`: servidor iniciou sobre PostgreSQL e informou migrations aplicadas.
- pgvector: extensão `vector 1.0.0`.
- `rag_document_chunks.embedding`: `vector(1536)`.
- Índice vetorial: `rag_document_chunks_embedding_idx USING hnsw (embedding vector_cosine_ops)`.

## Smoke test

- Professora criada por `npm run teacher:create` em console interativo e confirmada no PostgreSQL.
- Professora adicional criada pelo seed explícito: login HTTP `200`.
- Painel da professora: `200`.
- Aluno criado pelo fluxo existente `POST /auth/register`: `201`.
- Painel do aluno: `200`.
- Upload de PDF pela professora: material criado e resposta HTTP JSON de sucesso; a tentativa de indexação RAG falhou como esperado para o PDF mínimo de teste inválido para extração.
- Download autenticado da professora: `200`.
- Download autenticado do material direcionado para o aluno: `200`.
- Logout da professora: resposta de sucesso.
- Login do aluno: sucesso HTTP.

## Segurança

O `.env` local usado na validação não foi criado a partir de valores reais e está coberto por `.gitignore`. Senhas e credenciais locais não foram adicionadas ao repositório nem ao Compose/README. A senha da professora criada interativamente foi definida no terminal e não foi registrada em arquivos versionados.
