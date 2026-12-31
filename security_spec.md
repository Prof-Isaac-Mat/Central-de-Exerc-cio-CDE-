# Especificação de Segurança do Firestore (CDE)

## 1. Invariantes de Dados
1. **Privacidade / Sem PII**: `participants` armazena exclusivamente códigos anônimos (`^[A-Za-z0-9_-]{2,24}$`). Nunca armazena nome completo, e-mail, telefone ou endereço.
2. **Controle Docente Exclusivo**: Apenas o professor autenticado via Google com e-mail verificado (`isaacaguiarunimat@gmail.com`) ou cadastrado em `/admins/{uid}` pode:
   - Alterar `/settings/classroom` (Modo Coleta e módulos liberados globalmente).
   - Listar todos os documentos de `/participants` e `/sessionRecords`.
   - Modificar `grantedModules` (liberação individual de módulo por participante).
   - Excluir documentos de `/participants` e `/sessionRecords`.
3. **Isolamento entre Estudantes**:
   - Estudantes não podem listar `/participants` nem ler/listar `/sessionRecords`.
   - Estudantes só podem atualizar campos de progresso próprios (`lastSeenAt`, `level1CompletedModules`, `level3UnlockedModules`, `completedExerciseIds`), nunca `grantedModules` ou `createdAt`.
   - Em `/sessionRecords`, o estudante só pode atualizar campos de pós-tarefa (`affectiveRating`, `studentNote`, `reflectionQuestion`, `studentExplanation`, `contingencyEvents`) mantendo imutáveis `id`, `participantCode`, `module`, `fadingLevel`, `attempts`, `hintsViewed`, `outcome`, `timestamp` e `createdAt`.
4. **Limites de Tamanho e Tipos**: Toda string possui `size()` mínimo e máximo explícitos, e toda lista possui limite rígido (`<= 4`, `<= 20` ou `<= 32`) e checagem de conteúdo.

## 2. Payloads Adversariais ("Dirty Dozen")
1. Estudante tentando `update` em `/settings/classroom` com `{ collectionMode: false }` → `PERMISSION_DENIED`.
2. Estudante tentando `list` em `/sessionRecords` → `PERMISSION_DENIED`.
3. Estudante tentando `get` em `/sessionRecords/{outroId}` → `PERMISSION_DENIED`.
4. Estudante tentando `list` em `/participants` → `PERMISSION_DENIED`.
5. Estudante tentando `create` em `/participants/8A-01` com `grantedModules: ['division']` → `PERMISSION_DENIED`.
6. Estudante tentando `update` em `/participants/8A-01` alterando `grantedModules` → `PERMISSION_DENIED`.
7. Estudante tentando `update` em `/participants/8A-01` adicionando campo fantasma `isAdmin: true` → `PERMISSION_DENIED`.
8. Estudante tentando `create` em `/sessionRecords/abc` com `email` spoofado ou campo extra `shadowField: 1` → `PERMISSION_DENIED`.
9. Estudante tentando `create` em `/participants/<150 chars>` (ID poisoning) → `PERMISSION_DENIED`.
10. Estudante tentando `create` em `/sessionRecords/r1` com `studentExplanation` de 5000 caracteres → `PERMISSION_DENIED`.
11. Usuário autenticado com e-mail igual ao do professor, mas `email_verified: false`, tentando ler `/sessionRecords` → `PERMISSION_DENIED`.
12. Estudante tentando `update` em `/sessionRecords/r1` alterando `outcome` ou `attempts` após criação → `PERMISSION_DENIED`.
