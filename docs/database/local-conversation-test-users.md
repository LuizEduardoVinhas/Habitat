# Local Conversation Test Users

Estas contas existem apenas para validar a coleção `api/bruno/conversations` no PostgreSQL local. Os endereços usam o domínio reservado `example.invalid` e não recebem e-mails.

| Papel | E-mail |
| --- | --- |
| Professora | `conversation.teacher@example.invalid` |
| Aluno vinculado | `conversation.student@example.invalid` |
| Responsável vinculado ao aluno | `conversation.guardian@example.invalid` |
| Responsável não vinculado | `conversation.unlinked-guardian@example.invalid` |
| Aluno não participante | `conversation.outsider-student@example.invalid` |

O comando `npm run seed:conversation-test-users` gera senhas aleatórias quando ainda não existem e as grava somente no `.env` local, ignorado pelo Git. O próprio `User.create()` aplica o mesmo hash bcrypt do cadastro da aplicação. As senhas não ficam neste documento nem no ambiente Bruno versionado; este último mantém placeholders de senha.

O seed exige `NODE_ENV=development`, `ENABLE_LOCAL_CONVERSATION_TEST_SEED=true`, PostgreSQL e `DATABASE_URL` apontando exatamente para `habitat` em `localhost:15432`. Em produção, staging, SQLite ou outro destino, ele aborta antes de conectar ao banco. Para executar os pedidos pela CLI Bruno, passe as senhas do `.env` como overrides `teacherPassword`, `studentPassword`, `guardianPassword`, `unlinkedGuardianPassword` e `otherStudentPassword`; não copie esses valores para arquivos versionados.
