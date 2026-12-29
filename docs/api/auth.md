# Mersal Identity & JWT API (`FR-01`, `FR-02`, `NFR 4.2`)

Base prefix: `/api`

## Token Architecture
- **Access Token (JWT, `HS256`):** Short-lived (`15m` default), pinned with `iss` (`mersal-api`) and `aud` (`mersal-client`), sent via `Authorization: Bearer <accessToken>` and kept **in memory only** on the frontend.
- **Refresh Token (Opaque CSPRNG):** Stored in PostgreSQL (`REFRESH_TOKEN`) as a **SHA-256 hash**, delivered via an `HttpOnly`, `SameSite=Lax`, `Path=/api/auth` cookie (`mersal_refresh_token`, `Secure` in production). Rotated on every refresh with **reuse detection** (replaying a revoked token revokes all active tokens for that account).

## Endpoints

### `POST /api/auth/register` (Public, rate-limited: 5 req / 60s)
Registers a new **CUSTOMER** account (`FR-01`). Passing `accountType` or unknown fields is rejected (`400 Bad Request`). Phone numbers are normalized (Arabic-Indic digits converted; spaces, dashes, and parentheses stripped) and validated against `^\+?[0-9]{9,15}$`.

**Request body:**
```json
{
  "name": "أحمد علي",
  "phone": "777123456",
  "email": "ahmed@example.com",
  "password": "StrongPassword123"
}
```
*(Note: `email` is optional.)*

**Responses:**
- `201 Created`: `{ "accessToken": "<jwt>", "account": { "id", "name", "phone", "email", "accountType", "createdAt" } }` + `Set-Cookie: mersal_refresh_token=...; HttpOnly`
- `400 Bad Request`: Validation error or unexpected fields
- `409 Conflict`: Phone or email already registered (handles both pre-check and concurrent Prisma `P2002` violations)

---

### `POST /api/auth/login` (Public, rate-limited: 10 req / 60s)
Logs in with **phone or email** + password (`FR-02`).

**Request body:**
```json
{
  "identifier": "777123456",
  "password": "StrongPassword123"
}
```

**Responses:**
- `200 OK`: `{ "accessToken": "<jwt>", "account": { "id", "name", "phone", "email", "accountType", "createdAt" } }` + `Set-Cookie: mersal_refresh_token=...; HttpOnly`
- `401 Unauthorized`: Generic message (`بيانات تسجيل الدخول غير صحيحة`) for both unknown identifier and wrong password (constant-time bcrypt comparison prevents user enumeration)

---

### `POST /api/auth/refresh` (Public, rate-limited: 20 req / 60s)
Reads `mersal_refresh_token` from cookies, validates it against the database, atomically rotates the token, and returns a fresh access token.

**Responses:**
- `200 OK`: `{ "accessToken": "<jwt>", "account": { "id", "name", "phone", "email", "accountType", "createdAt" } }` + rotated `Set-Cookie`
- `401 Unauthorized`: Missing, invalid, expired, or revoked token (clears cookie; revokes all active tokens for the account if a revoked token is reused)

---

### `POST /api/auth/logout` (Public, rate-limited: 20 req / 60s)
Revokes the refresh token (if present) and clears the `mersal_refresh_token` cookie. Idempotent.

**Responses:**
- `204 No Content`

---

### `GET /api/auth/me` (Protected — `Authorization: Bearer <accessToken>`)
Returns the authenticated user's public account profile (never includes `passwordHash`).

**Responses:**
- `200 OK`: `{ "id", "name", "phone", "email", "accountType", "createdAt" }`
- `401 Unauthorized`: Missing, invalid, or expired token
- `404 Not Found`: Account no longer exists

---

### `GET /api/health` (Public)
Health check returning `{ "status": "ok", "service": "mersal-backend" }`.

## Protecting Downstream Endpoints (Payment & Order Tracking)
`ThrottlerGuard`, `JwtAuthGuard`, and `RolesGuard` are registered globally in `AppModule`. Routes are **protected by default** unless marked `@Public()`.

```typescript
@Roles(AccountType.MERCHANT, AccountType.DELIVERY_PERSON, AccountType.ADMIN)
@Patch(':orderId/status')
updateStatus(@CurrentUser() user: AuthenticatedUser) {
  // ...
}
```

## Setup & Tests
```bash
cd backend
# Set DATABASE_URL in .env (and SEED_DEFAULT_PASSWORD to seed dev roles)
npx prisma migrate dev --name init_identity
npm run prisma:seed

npm test
npm run test:e2e
npm run build
```

## JWT Claims
Only minimal claims are included:
- `sub`: `Account_ID` (positive integer)
- `accountType`: `CUSTOMER` | `MERCHANT` | `DELIVERY_PERSON` | `ADMIN`
- `iss`: `mersal-api` (configurable via `JWT_ISSUER`)
- `aud`: `mersal-client` (configurable via `JWT_AUDIENCE`)
- `iat`, `exp`
