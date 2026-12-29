# Contrato da API JSON

Este documento define o contrato proposto para o front React. Nenhum endpoint descrito aqui foi implementado neste pedaço. Os nomes das rotas são em inglês e iniciam com `/api`.

## Inventário atual e mapeamento proposto

| Área | Rotas atuais | Contrato proposto |
| --- | --- | --- |
| Autenticação | `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/me` | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/csrf` |
| Materiais | `/admin/materials`, `/admin/materials/:id/index`, `/materials/:id/file`, páginas `/admin/materials` e `/student/materials/:id` | `/api/materials`, `/api/materials/:id`, `/api/materials/:id/download`, `/api/materials/:id/reindex` |
| Envios | `/student/submissions`, `/submissions/:id/file`, `/admin/submissions/:id/review` | `/api/submissions`, `/api/submissions/:id`, `/api/submissions/:id/download`, `/api/submissions/:id/review` |
| Agenda | `/appointments`, `/admin/appointments/:id/status` | `/api/appointments`, `/api/appointments/:id/status` |
| Responsável | `/guardian/dashboard/:studentId?` | `/api/guardian/students`, `/api/guardian/students/:studentId/dashboard` |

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

Pública. Entrada: dados atuais do formulário público de aula. Resposta 201. Erros: 400, 409.

### `GET /api/appointments`

Lista conforme papel. Professora vê a agenda administrativa; usuário autenticado vê suas próprias aulas quando aplicável. Resposta 200. Erros: 401, 403.

### `PATCH /api/appointments/:id/status`

Professora. Entrada: `status` (`PENDING`, `CONFIRMED`, `CANCELLED`). Resposta 200. Erros: 400, 401, 403, 404, 409.

## Acompanhamento do responsável

### `GET /api/guardian/students`

Responsável autenticado lista os alunos vinculados. Resposta 200. Erros: 401, 403, 404.

### `GET /api/guardian/students/:studentId/dashboard`

Responsável autenticado consulta aulas, materiais e envios do aluno vinculado. Resposta 200. Erros: 401, 403, 404.

## Fora deste pedaço

Endpoints de IA/tutor, bloqueios de pesquisa, CRUD completo de usuários/áreas e implementação dos endpoints JSON não entram neste contrato inicial, exceto rotas necessárias ao vínculo do responsável. Não há implementação de endpoint neste pedaço.

## Decisões que podem exigir aprovação

1. Provisionamento da conta responsável: o cadastro público atual cria aluno; a API proposta não define como responsável é criado/vinculado. Recomenda-se provisionamento pela professora ou fluxo administrativo dedicado.
2. Nomes e granularidade dos recursos guardian devem ser confirmados antes da implementação, inclusive se o dashboard agregado continua em uma única rota.
3. Downloads binários são exceção ao envelope JSON. Confirmação necessária apenas se o padrão desejado para React for resposta JSON com URL assinada em vez de `application/pdf`.
