# Contrato da API JSON

Este documento define o contrato JSON do front React. Os nomes das rotas são em inglês e iniciam com `/api`.

## Inventário atual e mapeamento proposto

| Área | Rotas atuais | Contrato proposto |
| --- | --- | --- |
| Autenticação | `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/me` | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/csrf` |
| Materiais | `/admin/materials`, `/admin/materials/:id/index`, `/materials/:id/file`, páginas `/admin/materials` e `/student/materials/:id` | `/api/materials`, `/api/materials/:id`, `/api/materials/:id/download`, `/api/materials/:id/reindex` |
| Envios | `/student/submissions`, `/submissions/:id/file`, `/admin/submissions/:id/review` | `/api/submissions`, `/api/submissions/:id`, `/api/submissions/:id/download`, `/api/submissions/:id/review` |
| Agenda | `/appointments`, `/admin/appointments/:id/status` | `/api/appointments`, `/api/appointments/:id/status` |
| Responsável | `/guardian/dashboard/:studentId?` | `/api/guardian/students`, `/api/guardian/students/:studentId/dashboard` |
| Conversas | Não há rotas atuais | `/api/conversations`, `/api/conversations/:conversationId/messages`, `/api/conversations/:conversationId/attachments/:attachmentId/download` |

## Convenções

Autenticação usa a sessão existente (`connect.sid`). Rotas que alteram estado exigem o token CSRF atual no header `X-CSRF-Token` ou no campo `_csrf` de multipart. `GET /api/auth/csrf` inicia/retorna a sessão CSRF.

Respostas JSON de sucesso usam:

```json
{
  "data": {}
}
```

O valor de `data` é sempre um objeto. Coleções usam `{"data":{"items":[],"meta":{"total":0}}}`. O formato binário de download é exceção: `200` com `application/pdf` e `Content-Disposition`, sem envelope JSON.

Erros usam formato único:

```json
{
  "error": {
    "code": "MACHINE_READABLE_CODE",
    "message": "Mensagem legível por pessoa.",
    "details": {}
  }
}
```

`details` é opcional. Códigos sugeridos: `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `INVALID_CSRF`, `UPLOAD_ERROR`, `INTERNAL_ERROR`.

| Situação | Status |
| --- | --- |
| Consultado/alterado com sucesso | 200 |
| Recurso criado com sucesso | 201 |
| Entrada inválida ou payload incompleto | 400 |
| Sem sessão autenticada | 401 |
| Sessão válida, mas sem papel/recurso permitido ou CSRF inválido | 403 |
| Recurso inexistente | 404 |
| Conflito de estado ou unicidade | 409 |

## Autenticação

### `GET /api/auth/csrf`

Retorna `{ "data": { "csrfToken": "..." } }`. 200.

### `POST /api/auth/register`

Entrada: `email`, `password`, `full_name`, `guardian_name`, `guardian_phone`, `guardian_relationship`. Cria aluno e perfil. Resposta 201: usuário da sessão. Erros: 400, 409, 403.

### `POST /api/auth/login`

Entrada: `email`, `password`, `remember?`. Resposta 200: usuário da sessão. Erros: 400, 401, 403.

### `DELETE /api/auth/logout`

Sem corpo. Resposta 200. Erros: 401, 403.

### `GET /api/auth/me`

Resposta 200 com usuário da sessão. Erros: 401.

## Materiais

### `GET /api/materials`

Lista materiais visíveis ao usuário autenticado. Resposta 200. Erros: 401.

### `GET /api/materials/:id`

Detalhe autorizado. Resposta 200. Erros: 401, 403, 404.

### `GET /api/materials/:id/download`

Download autenticado e autorizado. Resposta 200 `application/pdf`. Erros: 401, 403, 404.

### `POST /api/materials`

Multipart, professora. Campos: `title`, `description?`, `subject_area_id`, `target_student_id?`, `file`. Resposta 201 com material e estado RAG. Erros: 400, 401, 403, 404.

### `POST /api/materials/:id/reindex`

Professora. Resposta 200 com estado RAG. Erros: 401, 403, 404.

## Envios

### `GET /api/submissions`

Lista conforme papel: aluno vê os próprios; professora vê os recebidos. Resposta 200. Erros: 401.

### `GET /api/submissions/:id`

Detalhe autorizado. Resposta 200. Erros: 401, 403, 404.

### `POST /api/submissions`

Multipart, aluno. Campos: `title`, `description?`, `file`. Resposta 201. Erros: 400, 401, 403.

### `GET /api/submissions/:id/download`

Download autorizado para aluno/professora. Resposta 200. Erros: 401, 403, 404.

### `PATCH /api/submissions/:id/review`

Professora. Entrada: `status`, `teacher_response?`, `reviewed_at?`. Resposta 200. Erros: 400, 401, 403, 404, 409.

## Agenda

### `POST /api/appointments`

Pública; exige CSRF por alterar estado. Entrada: `subject_area_id`, `start_time`, `student_name`, `guardian_contact`, `profile?` (lista de marcadores conhecidos) e `observations?`. A duração é calculada pelo servidor em 50 minutos; `end_time` não é aceito como entrada. Se houver sessão de aluno, o agendamento fica associado a esse aluno.

Resposta 201:

```json
{
  "data": {
    "appointment": {
      "id": "uuid",
      "studentId": "uuid",
      "subjectAreaId": "uuid",
      "subjectArea": { "id": "uuid", "code": "LANGUAGES", "name": "Linguagens" },
      "startTime": "timestamp",
      "endTime": "timestamp",
      "status": "PENDING",
      "createdAt": "timestamp"
    },
    "protocol": "ST-...",
    "emailNotification": "sent"
  }
}
```

`studentId` pode ser `null` para solicitação pública sem sessão de aluno. `emailNotification` é `sent`, `not_configured` ou `failed`. Erros: 400, 403 (CSRF inválido), 409.

### `GET /api/appointments`

Exige sessão autenticada. Professora vê todos os agendamentos; aluno vê os próprios; responsável vê os agendamentos de alunos atualmente vinculados. Resposta 200:

```json
{
  "data": {
    "items": [{
      "id": "uuid",
      "studentId": "uuid",
      "subjectAreaId": "uuid",
      "subjectArea": { "id": "uuid", "code": "LANGUAGES", "name": "Linguagens" },
      "startTime": "timestamp",
      "endTime": "timestamp",
      "status": "PENDING",
      "createdAt": "timestamp"
    }],
    "meta": { "total": 1 }
  }
}
```

Somente a resposta da professora inclui `request` (`studentName`, `guardianContact`, `profile`, `observations`), pois contém dados fornecidos no pedido. Erros: 401, 403.

### `PATCH /api/appointments/:id/status`

Professora; exige CSRF. Entrada: `status` (`PENDING`, `CONFIRMED`, `CANCELLED`). Resposta 200 em `data.appointment`, com os mesmos campos da agenda e o `request` visível à professora. Erros: 400, 401, 403, 404, 409.

## Acompanhamento do responsável

### `GET /api/guardian/students`

Responsável autenticado lista somente os alunos vinculados no momento. Resposta 200: `data.items` contém `{ id, name, email }` e `data.meta.total`. Erros: 401, 403.

### `GET /api/guardian/students/:studentId/dashboard`

Responsável autenticado consulta `data.student`, `data.appointments`, `data.materials` e `data.submissions` somente se o aluno estiver vinculado. Aulas canceladas são omitidas, como no painel EJS atual. Aluno inexistente ou não vinculado retorna 404 para não revelar o recurso. Erros: 401, 403, 404.

## Conversas

As conversas são isoladas por par aluno-professora. O aluno e os responsáveis atualmente vinculados a ele são participantes da conversa. A professora participante é a professora indicada ao abrir a conversa. Um responsável só pode abrir e consultar conversas de alunos vinculados a sua conta; aluno só abre conversa própria; professora só abre conversas em que é a professora indicada. Consultas e downloads exigem participação explícita.

### `GET /api/conversations`

Lista somente conversas das quais a sessão é participante. Resposta 200:

```json
{
  "data": {
    "items": [{
      "id": "uuid",
      "studentId": "uuid",
      "teacherId": "uuid",
      "student": { "id": "uuid", "role": "STUDENT", "name": "Nome" },
      "teacher": { "id": "uuid", "role": "TEACHER", "name": "Nome" },
      "participants": [{ "userId": "uuid", "role": "GUARDIAN" }],
      "createdAt": "timestamp",
      "updatedAt": "timestamp"
    }],
    "meta": { "total": 1 }
  }
}
```

Erros: 401.

### `POST /api/conversations`

Abre ou cria a conversa; a operação é idempotente para o mesmo par aluno-professora. Entrada JSON:

- Professora: `student_id`; `teacher_id` é a própria sessão e não precisa ser enviado.
- Aluno: `teacher_id`; `student_id` pode ser omitido ou deve ser o próprio aluno.
- Responsável: `student_id` e `teacher_id`; o aluno precisa estar vinculado ao responsável.

Ao abrir, o sistema garante a participação do aluno, da professora e dos responsáveis atualmente vinculados. Resposta 201 se criada ou 200 se já existia: `{ "data": { "conversation": {}, "created": true } }`. Erros: 400 para IDs/payload inválidos, 401 sem sessão, 403 para papel ou professora incompatível, 404 para aluno/professora inexistente ou aluno sem vínculo com o responsável.

### `GET /api/conversations/:conversationId/messages`

Lista mensagens em ordem cronológica. Query opcional: `limit` (padrão 50, máximo 100) e `offset` (padrão 0). Resposta 200: `{ "data": { "items": [{ "id": "uuid", "conversationId": "uuid", "text": "texto ou null", "sender": { "id": "uuid", "role": "STUDENT", "name": "Nome" }, "attachment": null, "createdAt": "timestamp" }], "meta": { "total": 0, "limit": 50, "offset": 0 } } }`. Anexo presente inclui `id`, `filename`, `mimeType` e `sizeBytes`, nunca o nome interno de armazenamento. Erros: 400 para paginação inválida, 401, 404 para conversa indisponível ao usuário.

### `POST /api/conversations/:conversationId/messages`

Multipart com `text` opcional (até 4.000 caracteres) e `attachment` opcional. Pelo menos um dos dois deve ser fornecido. Resposta 201: `{ "data": { "message": {} } }`. O anexo aceita PDF, JPG/JPEG ou PNG, até 10 MiB; conteúdo é conferido contra o tipo informado e o arquivo fica fora da área pública. CSRF é obrigatório pelo header `X-CSRF-Token` ou campo `_csrf`. Erros: 400 para texto vazio sem arquivo, tipo/tamanho inválido ou conteúdo incompatível; 401, 403 para CSRF inválido ou 404 para conversa indisponível ao usuário.

### `GET /api/conversations/:conversationId/attachments/:attachmentId/download`

Download binário autenticado, somente para participante da conversa e para anexo pertencente a uma mensagem daquela conversa. Resposta 200 com o tipo MIME validado e `Content-Disposition`. Erros: 401, 404 para conversa/anexo inexistente ou não autorizado.

## Fora deste pedaço

Endpoints de IA/tutor, bloqueios de pesquisa e CRUD completo de usuários/áreas ficam fora deste contrato.

## Decisões que podem exigir aprovação

1. Provisionamento da conta responsável: o cadastro público atual cria aluno; a API proposta não define como responsável é criado/vinculado. Recomenda-se provisionamento pela professora ou fluxo administrativo dedicado.
2. Nomes e granularidade dos recursos guardian devem ser confirmados antes da implementação, inclusive se o dashboard agregado continua em uma única rota.
3. Downloads binários são exceção ao envelope JSON. Confirmação necessária apenas se o padrão desejado para React for resposta JSON com URL assinada em vez de `application/pdf`.
4. A conversa é separada por aluno e professora; todos os responsáveis atualmente vinculados ao aluno participam. Alterações futuras no vínculo dão acesso à conversa depois que o usuário abre a conversa novamente; a remoção do vínculo revoga o acesso imediatamente.
