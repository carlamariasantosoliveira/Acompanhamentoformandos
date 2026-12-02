# Security Specification — Acompanhamento aos Formandos

## 1. Data Invariants
1. **Visit Code Identity**: Every document in `/visitas/{visitaId}` has `visitaId == data.codigo` matching `^VIS-[A-Z0-9]{4}$`.
2. **Terminal Evaluation Lock**: A visit starts as `estado == "Pendente"` with `rating == ""`. Once evaluated (`estado == "Comprovado"`), non-admin clients cannot re-evaluate, downgrade, or alter `rating`, `feedback`, or `data_av`.
3. **Immutable Visit Metadata on Evaluation**: When a Formando submits an evaluation (`update`), `id`, `codigo`, `escola`, `formando`, `turma`, `data`, `hora`, and `created_at` MUST remain unchanged (`affectedKeys().hasOnly(['estado', 'rating', 'feedback', 'data_av'])`).
4. **Role Config Protection**: `/utilizadores/{roleId}` cannot be listed (`allow list: if false`), never stores plaintext passwords (only SHA-256 `passwordHash`), and cannot be overwritten or deleted by non-admin users.
5. **Strict Schema & Bounds**: Every string has `.size()` bounds; unknown shadow fields are rejected via `keys().hasAll(...) && keys().hasOnly(...)`.

## 2. "Dirty Dozen" Attack Payloads (All Expected to Fail with PERMISSION_DENIED)
1. **Shadow Field Injection on Visita Create**: `{ ..., isAdmin: true }` -> Blocked by `keys().hasOnly(...)`.
2. **Invalid Visit Code Format**: `visitas/BAD_CODE` with `{ codigo: "BAD_CODE", ... }` -> Blocked by `codigo.matches('^VIS-[A-Z0-9]{4}$')`.
3. **ID Mismatch Poisoning**: `visitas/VIS-AAAA` with `{ codigo: "VIS-BBBB", ... }` -> Blocked by `incoming().codigo == visitaId`.
4. **Re-Evaluation After Comprovado**: Updating `visitas/VIS-ZF35` (where `estado == "Comprovado"`) to change `rating` -> Blocked by `existing().estado == 'Pendente'`.
5. **Tampering Immutable Fields During Evaluation**: Updating `escola` or `formando` alongside `estado: "Comprovado"` -> Blocked by `affectedKeys().hasOnly(['estado', 'rating', 'feedback', 'data_av'])`.
6. **Invalid Rating Enum**: Updating `rating: "SuperBom"` -> Blocked by `rating in ['Excelente', 'Muito Bom', 'Bom', 'Suficiente', 'Insuficiente']`.
7. **Oversized Feedback String (DoW)**: Updating `feedback` with 5,000 characters -> Blocked by `feedback.size() <= 2000`.
8. **Oversized Document ID Poisoning**: Creating `/visitas/<150-char-id>` -> Blocked by `isValidId(visitaId)` (`size() <= 128`).
9. **Listing Utilizadores Collection**: Querying `collection(db, 'utilizadores')` -> Blocked by `allow list: if false`.
10. **Overwriting Utilizador Password Hash**: Updating `/utilizadores/formador` as unauthenticated user -> Blocked by `allow update: if isAdmin()`.
11. **Creating Unknown Role Document**: Creating `/utilizadores/superadmin` -> Blocked by `roleId in ['formador', 'camara']`.
12. **Shadow Field on Turma Create**: Creating `/turmas/99` with `{ id: 99, nome: "Turma X", created_at: "...", extra: 1 }` -> Blocked by `keys().hasOnly(['id', 'nome', 'created_at'])`.
