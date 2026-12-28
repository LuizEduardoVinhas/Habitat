# PostgreSQL Backup and Restore

## Quando fazer backup

Faça backup antes de migrations, mudanças estruturais, atualizações da aplicação e operações de manutenção. Também faça cópias periódicas conforme a rotina operacional adotada; nunca guarde o único backup no mesmo volume que os dados do banco.

## Criar um backup

No Windows, com Docker Compose ativo, execute os comandos a partir da raiz do projeto:

```powershell
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupDir = "C:\Users\<usuario>\habitat-backups"
New-Item -ItemType Directory -Force $backupDir | Out-Null
docker exec habitat-postgres-1 pg_dump -U habitat -d habitat -Fc -f /tmp/habitat.dump
docker cp habitat-postgres-1:/tmp/habitat.dump "$backupDir\habitat-$stamp.dump"
docker exec habitat-postgres-1 rm -f /tmp/habitat.dump
```

- `pg_dump`: cria o conteúdo lógico do banco em formato customizado, que permite restauração seletiva e uso por `pg_restore`.
- `-Fc`: usa o formato customizado.
- `docker cp`: transfere o arquivo do contêiner para uma pasta fora do repositório.
- A data/hora no nome permite identificar o ponto no tempo e evita sobrescrever backups anteriores.

Armazene backups fora do repositório. `backups/`, `habitat-backups/` e `*.dump` estão no `.gitignore`, mas senhas e dados de menores continuam sendo sensíveis e precisam de proteção adequada.

## Restaurar em banco separado

Crie um banco exclusivo para ensaio/restauração; não restaure diretamente sobre o banco em uso:

```powershell
docker exec habitat-postgres-1 dropdb -U habitat --if-exists habitat_restore_test
docker exec habitat-postgres-1 createdb -U habitat habitat_restore_test
docker cp "C:\Users\<usuario>\habitat-backups\habitat-<data>.dump" habitat-postgres-1:/tmp/habitat.restore.dump
docker exec habitat-postgres-1 pg_restore -U habitat -d habitat_restore_test --clean --if-exists /tmp/habitat.restore.dump
```

- `dropdb --if-exists` remove apenas o banco de ensaio explicitamente nomeado.
- `createdb`: cria um banco vazio para receber o backup.
- `docker cp`: coloca o arquivo de backup dentro do contêiner.
- `pg_restore`: restaura o arquivo customizado no banco separado.
- `--clean --if-exists`: remove objetos existentes antes de recriá-los; use apenas no banco de ensaio ou em procedimento de recuperação deliberado.

## Conferir após restaurar

Compare contagens entre banco original e banco restaurado:

```powershell
docker exec habitat-postgres-1 psql -U habitat -d habitat -P pager=off -c "SELECT 'users',count(*) FROM users UNION ALL SELECT 'profiles',count(*) FROM profiles UNION ALL SELECT 'subject_areas',count(*) FROM subject_areas UNION ALL SELECT 'materials',count(*) FROM materials UNION ALL SELECT 'sessions',count(*) FROM sessions UNION ALL SELECT 'rag_document_chunks',count(*) FROM rag_document_chunks;"

docker exec habitat-postgres-1 psql -U habitat -d habitat_restore_test -P pager=off -c "SELECT 'users',count(*) FROM users UNION ALL SELECT 'profiles',count(*) FROM profiles UNION ALL SELECT 'subject_areas',count(*) FROM subject_areas UNION ALL SELECT 'materials',count(*) FROM materials UNION ALL SELECT 'sessions',count(*) FROM sessions UNION ALL SELECT 'rag_document_chunks',count(*) FROM rag_document_chunks;"
```

Confira pgvector e o modelo vetorial:

```powershell
docker exec habitat-postgres-1 psql -U habitat -d habitat_restore_test -P pager=off -c "SELECT extname, extversion FROM pg_extension WHERE extname='vector';"
docker exec habitat-postgres-1 psql -U habitat -d habitat_restore_test -P pager=off -c "SELECT format_type(a.atttypid,a.atttypmod) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname='rag_document_chunks' AND a.attname='embedding';"
docker exec habitat-postgres-1 psql -U habitat -d habitat_restore_test -P pager=off -c "SELECT indexname,indexdef FROM pg_indexes WHERE tablename='rag_document_chunks';"
```

Confirme também tabelas principais, migrations aplicadas e fluxos login/painel/upload/download antes de considerar a restauração aceitável.

## Encerrar ensaio

Depois da conferência, apague somente o banco de ensaio:

```powershell
docker exec habitat-postgres-1 dropdb -U habitat habitat_restore_test
docker exec habitat-postgres-1 rm -f /tmp/habitat.restore.dump
```

Não use `dropdb` no banco em produção nem no banco local em uso sem procedimento deliberado de recuperação.
