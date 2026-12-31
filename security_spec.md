# Especificación de Seguridad — IdeaSearch

## 1. Invariantes de Datos
1. **Aislamiento de PII (`users/{uid}`)**: El email y datos privados del usuario solo son legibles por el dueño (`request.auth.uid == userId`) o por un administrador verificado.
2. **Prevención de escalada de privilegios**: Todo usuario nuevo debe registrarse con `role == "user"`. Ningún usuario no administrador puede modificar `role` ni escribir en `/admins/{uid}`.
3. **Administrador verificado**: El acceso por correo de administrador (`batacreatorslab@gmail.com`) exige estrictamente `request.auth.token.email_verified == true`.
4. **Propiedad e inmutabilidad en `ideas`**:
   - Lectura pública permitida únicamente para ideas con `status == "approved"`.
   - Solo el autor o un administrador puede editar o borrar una idea; un usuario normal no puede marcar `featured == true` ni alterar `authorId` o `createdAt`.
   - Cualquier usuario autenticado puede incrementar/decrementar `savesCount` en ±1 en una operación específica de guardado.
5. **Tableros e ideas guardadas**: Cada usuario solo lee, lista, crea, actualiza y borra sus propios `boards` y `savedIdeas`.
6. **Semilla única (`meta/seedStatus`)**: Solo administradores pueden escribir en `/meta/{docId}` y crear las 30 ideas de ejemplo con `seedKey`.

## 2. Payloads Adversarios ("Dirty Dozen")
1. Crear `/users/attacker` con `{ role: "admin" }` → `PERMISSION_DENIED`.
2. Actualizar `/users/alice` intentando cambiar `role` a `"admin"` → `PERMISSION_DENIED`.
3. Leer `/users/bob` siendo `alice` (exposición de email) → `PERMISSION_DENIED`.
4. Falsificar email admin con `email_verified: false` → `PERMISSION_DENIED`.
5. Crear `/ideas/fake1` con `authorId: "other_user"` → `PERMISSION_DENIED`.
6. Crear `/ideas/fake2` con campo fantasma `isVerified: true` → `PERMISSION_DENIED`.
7. Crear `/ideas/fake3` con `featured: true` siendo usuario normal → `PERMISSION_DENIED`.
8. Actualizar `/ideas/abc` cambiando `title` siendo otro usuario → `PERMISSION_DENIED`.
9. Inyectar ID inválido de 200 caracteres en `/boards/{id}` → `PERMISSION_DENIED`.
10. Listar `/boards` sin filtrar por `ownerId == request.auth.uid` → `PERMISSION_DENIED`.
11. Escribir en `/admins/alice` desde cliente → `PERMISSION_DENIED`.
12. Actualizar `/ideas/abc` con `savesCount: 999999` desde un usuario normal → `PERMISSION_DENIED`.
