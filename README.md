# Habitat — ecossistema de ensino

Plataforma de aprendizagem com áreas públicas, painel do aluno, painel da professora, agendamento de aulas, materiais didáticos e um assistente de estudos com IA baseado nos PDFs publicados. Apoio a aulas particulares para 10 a 15 alunos de 7 a 15 anos e seus responsáveis.

Conceito e escopo da v1 em `docs/concept-and-v1.md`, requisitos em `docs/requirements.md`, regras do projeto em `docs/project-rules.md` e diagramas em `docs/diagrams/`.

## Estado atual

**Verificado:**
- Servidor Express inicia localmente com SQLite.
- Smoke checks básicos respondem: `/health` e `/` com `200`, `/admin/dashboard` redireciona para autenticação.

**Implementado, ainda sem verificação de ponta a ponta:**
- Agendamento, materiais, envio de atividades e painéis do aluno e da professora.
- Assistente de estudos com RAG sobre materiais publicados. A documentação em `docs/IMPLEMENTACAO-RAG.md` registra chamadas simuladas; resposta real de provedor ainda não foi evidenciada.

**Em andamento:**
- Fundação web React + Vite + TypeScript + Tailwind com login, sessão persistente e integração à API. Telas de negócio e PWA ainda não implementados.
- App mobile.
- Papel de responsável com conta própria.
- Testes automatizados, observabilidade e deploy.
- O sistema não está em produção.

## Requisitos

- Node.js 20 ou superior
- npm
- PostgreSQL com pgvector para o assistente de IA, ou SQLite local para desenvolvimento sem IA

## Instalação e execução

```bash
npm ci
```

Copie `.env.example` para `.env` e preencha apenas as credenciais necessárias no arquivo local. Nunca publique `.env`.

**PowerShell:**
```powershell
Copy-Item .env.example .env
```

**Git Bash ou Linux/macOS:**
```bash
cp .env.example .env
```

```bash
npm start
```

Antes de iniciar pela primeira vez, aplique as migrations versionadas:
```bash
npm run db:migrate
```

O servidor inicia em `http://localhost:3000` após as migrations. Sem `DATABASE_URL`, o projeto usa SQLite em `data/saas-teacher.sqlite` e o assistente de IA não funciona. Com `DATABASE_URL`, conecta ao PostgreSQL com TLS e a migration cria a tabela vetorial com pgvector quando o servidor PostgreSQL oferece a extensão. O servidor não cria ou altera tabelas durante a inicialização. O assistente também exige a chave do provedor no `.env`; chave ausente ou inválida significa assistente indisponível, não execução completa.

### PostgreSQL local com pgvector

1. Copie `.env.example` para `.env` e defina `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT` e `DATABASE_URL`. A URL deve usar os mesmos valores do PostgreSQL e `sslmode=disable` para o banco local, por exemplo:
   ```text
   postgresql://habitat:<POSTGRES_PASSWORD>@localhost:<POSTGRES_PORT>/habitat?sslmode=disable
   ```
   Não publique a senha ou o `.env` preenchido.
2. `docker compose up -d postgres` cria/inicia o contêiner PostgreSQL pgvector em segundo plano e mantém os dados no volume nomeado `habitat_pgdata`.
3. `docker compose ps postgres` confirma o estado do contêiner; use `docker compose logs postgres` para diagnosticar a inicialização.
4. `npm run db:migrate` conecta usando `DATABASE_URL` e aplica o schema completo, inclusive pgvector e a tabela vetorial.
5. `npm start` inicia o Habitat sobre o PostgreSQL migrado.

O Compose lê nome do banco, usuário e senha de `.env` local; a porta pode ser alterada por `POSTGRES_PORT`. Reexecutar `docker compose up -d postgres` não recria os dados enquanto o volume estiver preservado. Para remover o contêiner e o volume localmente, use `docker compose down -v` apenas quando quiser apagar os dados.

Para desenvolver com o servidor e a compilação de CSS em modo de observação:
```bash
npm run dev
```

Esse comando inicia o servidor Express e o Tailwind CSS em paralelo. As páginas HTML são renderizadas pelo EJS em `src/views`; `public` contém os arquivos estáticos, não um `index.html` independente.

### Front web React

Inicie a API em `http://localhost:3000` com `npm start` na raiz e, em outro terminal, inicie o front:
```powershell
cd web
npm install
npm run dev
```

O Vite encaminha `/api` para o Express local para compartilhar o cookie de sessão e o token CSRF sem configurar CORS. Consulte [web/README.md](web/README.md) para a compilação de produção.

Para compilar o CSS:
```bash
npm run css:build
```

Para criar a conta da professora no setup inicial:
```bash
npm run teacher:create
```

O comando solicita e confirma uma senha no terminal; não existe senha padrão.

Um usuário de desenvolvimento opcional só pode ser criado por comando explícito e exige variáveis locais:
```bash
npm run seed:development
```
Defina `DEVELOPMENT_SEED_EMAIL`, `DEVELOPMENT_SEED_PASSWORD`, `DEVELOPMENT_SEED_ROLE` e `DEVELOPMENT_SEED_FULL_NAME` no `.env` local. Sem todas elas, nenhum usuário é criado e o comando informa o que falta.

## Funcionalidades

- Página pública Habitat, disciplinas, metodologia e formulário de aula avaliativa.
- Cadastro e login de alunos com contato de responsável.
- Painel do aluno, agenda, materiais, envios para análise e assistente de IA.
- Painel da professora para agendamentos, bloqueios, materiais, envios e alunos.
- Ingestão de PDFs, embeddings e busca vetorial com PostgreSQL/pgvector.
- Notificações de novos agendamentos por e-mail quando SMTP estiver configurado.

As notificações usam SMTP opcional. Consulte `docs/NOTIFICACOES-AGENDAMENTO.md` para configuração. Uploads e banco local são dados de runtime e não fazem parte do Git.

## Documentos

- Conceito e escopo da v1
- Requisitos e rastreabilidade
- Regras do projeto
- Diagramas
- Implementação do RAG
- Notificações de agendamento

## GitFlow

**Branches permanentes:**
- `main`: versão estável e pronta para publicação.
- `develop`: integração do próximo ciclo de desenvolvimento.

**Branches de trabalho:**
- `feature/<description>`: novas funcionalidades, criada a partir de `develop` e integrada de volta em `develop` via pull request.
- `release/<version>`: preparação e correções de uma versão, criada de `develop`; ao finalizar, integrar em `main` e `develop` e marcar uma tag.
- `hotfix/<version>`: correção urgente criada de `main`; integrar em `main` e `develop` e marcar uma tag.

```bash
# Atualizar a linha de integração
git switch develop
git pull origin develop

# Começar uma funcionalidade
git switch -c feature/feature-name
# implemente e valide a mudança
git add .
git commit -m "feat: describe the feature"
git push -u origin feature/feature-name
# abra um pull request para develop

# Preparar uma versão
git switch develop
git pull origin develop
git switch -c release/1.1.0
# valide a versão e abra PRs para main e develop

# Corrigir produção
git switch main
git pull origin main
git switch -c hotfix/1.0.1
# corrija, valide e abra PRs para main e develop
```

Após publicar uma versão, marque-a, por exemplo, com `git tag v1.1.0` e envie a tag com `git push origin v1.1.0`. Configure proteção de `main` e `develop` no GitHub para exigir pull request e verificações antes do merge.

## Segurança e arquivos locais

Não adicione ao Git `.env`, cookies, chaves, bancos locais, PDFs enviados ou outros arquivos privados. Configure credenciais somente no ambiente local ou nos secrets do ambiente de deploy. O `.env.example` traz apenas valores de exemplo, sem e-mail, chave ou senha reais.