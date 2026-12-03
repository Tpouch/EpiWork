# Microsoft Login and Teacher Role Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Students and teachers sign in with Microsoft (Epitech tenant), admins keep email + password, and a new `teacher` role has every admin right except account management.

**Architecture:** A hand-written OIDC authorization code flow (PKCE, `state`, `nonce`) on the backend ends in the existing bearer-token session. Pure logic (claim checks, user decision, role rules) lives in `accounts/rules.js` and a new `accounts/microsoft.js`; the network call takes `fetch` as a parameter. The frontend gets a `/login/callback` route and a role helper.

**Tech Stack:** Node + Express 5, Prisma 7 / SQLite, Jest; React 19 + Vite, Tailwind v4, shadcn/Base UI. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-03-microsoft-login-design.md`

## Global Constraints

- No new dependency: `fetch` and `node:crypto` only. No Prisma schema change, no migration.
- Roles are exactly `student`, `teacher`, `admin`.
- Authorize request: `scope=openid profile email`, `response_mode=query`, `code_challenge_method=S256`, `prompt=select_account`.
- Env vars: `MICROSOFT_TENANT_ID`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `APP_URL`. Redirect URI is `<APP_URL>/api/auth/microsoft/callback`.
- Pending login entries live 10 minutes in memory.
- Error shape `{ error: { code, message } }`; never answer 401 for a business refusal on a logged-in call (the frontend treats any 401 as "session gone").
- App copy is in English. Tokens from the design system only, lucide icons at stroke 1.5.
- Commits: Conventional Commits, scopes `backend` / `frontend`, no attribution trailer of any kind.
- Run `pnpm test` (in `backend/`) after backend tasks, `pnpm build` (in `frontend/`) after frontend tasks.

## Review Focus

1. The callback URL is loaded twice (refresh, back button): the second load must redirect to `/login?error=MICROSOFT_STATE_INVALID`, not crash. Test in Task 4 (`take` returns null the second time).
2. The user cancels on Microsoft's page (`?error=access_denied` and no `code`): redirect to `/login?error=MICROSOFT_CANCELLED` with a readable message. Test in Task 4 (`callbackFailure`).
3. A teacher calls `/api/accounts*` directly: 403, even though every other staff route lets them in. Test in Task 1 (`requireAdmin` rejects a teacher).
4. A student whose old password still sits in the database tries the password form: refused with `INVALID_CREDENTIALS`, exactly like an unknown email, whether the password is right or not. Test in Task 2.
5. An admin's role changes while they are logged in elsewhere: their old sessions die, so the old rights stop at once. Test in Task 3.

---

### Task 1: Teacher role and staff guard (backend)

**Files:**
- Modify: `backend/src/accounts/rules.js`, `backend/src/accounts/rules.test.js`
- Modify: `backend/src/middleware/auth.js`, `backend/src/middleware/auth.test.js`
- Modify: every `backend/src/routes/*.js` that uses `requireAdmin`, except `accounts.js`
- Modify: `backend/src/routes/docs.js` (`canRead`)

**Interfaces:**
- Produces: `STAFF_ROLES = ['admin', 'teacher']`, `isStaff(role: string) -> boolean` (rules.js); `requireStaff(req, res, next)` (middleware/auth.js, same 401/403 shape as `requireAdmin`, 403 message `'Teacher or admin access required'`).

- [ ] **Step 1: Write failing tests**
  - rules.test.js: `isStaff('admin')` and `isStaff('teacher')` are true; `isStaff('student')`, `isStaff(undefined)` are false.
  - auth.test.js, `describe('requireStaff')`: 401 without user; 403 for a student; calls `next` for a teacher; calls `next` for an admin.
  - auth.test.js, `requireAdmin`: add `it('rejects a teacher with 403')`.
- [ ] **Step 2: Run** `pnpm test` → the new tests fail (`isStaff is not a function`, `requireStaff` undefined).
- [ ] **Step 3: Implement** `isStaff`, `requireStaff`. Replace `requireAdmin` by `requireStaff` in `checker.js`, `docs.js`, `progress.js`, `runs.js`, `sections.js`, `session.js`, `steps.js`, `uploads.js`, `workshops.js` (imports included). `accounts.js` keeps `requireAdmin`. In `docs.js` `canRead`, `user.role === 'admin'` becomes `isStaff(user.role)`.
- [ ] **Step 4: Run** `pnpm test` → all pass. `grep -rn requireAdmin backend/src/routes` lists only `accounts.js`.
- [ ] **Step 5: Commit** `feat(backend): add teacher role with staff access`

### Task 2: Password login for admins only, drop signup (backend)

**Files:**
- Modify: `backend/src/accounts/accounts.js`, `accounts.test.js`, `accountsManagement.test.js`
- Modify: `backend/src/accounts/rules.js`, `rules.test.js` (remove `signupKind`)
- Modify: `backend/src/routes/auth.js` (remove `/auth/lookup`, `/auth/signup`)
- Modify: `backend/src/routes/myWorkshops.test.js`, `solutionVisibility.test.js` (log the student in with `startSession`)
- Modify: `backend/prisma/seed.js` (seeded students get no `passwordHash`)

**Interfaces:**
- Produces: `startSession(prisma, user) -> { token, user }` is now exported from accounts.js (tests and Task 4 use it).
- Removes: `lookupEmail`, `signup`, `signupKind`, `studentEmailRequired`.

- [ ] **Step 1: Write failing tests** (accounts.test.js and accountsManagement.test.js)
  - `it('refuses password login for a student even with the right password')` → rejects `{ status: 401, code: 'USE_MICROSOFT' }`. Same test for a teacher.
  - `it('still logs an admin in with email and password')`.
  - `changePassword` for a student → rejects `{ status: 409, code: 'PASSWORD_ADMIN_ONLY' }`.
  - `resetPassword` on a student → rejects `{ status: 409, code: 'PASSWORD_ADMIN_ONLY' }`.
  - Delete the lookup/signup tests and the `signupKind` tests. Rewrite the existing student password tests (session revocation on change/reset) on an admin account; student sessions in tests come from `startSession`.
- [ ] **Step 2: Run** `pnpm test` → the new tests fail.
- [ ] **Step 3: Implement.** In `login`, after a known user is found and before checking the password, a non-admin throws `AccountError(401, 'USE_MICROSOFT', 'Students and teachers sign in with Microsoft.')` (401 is fine here: `/auth/*` 401s do not log anyone out). `changePassword` and `resetPassword` throw `AccountError(409, 'PASSWORD_ADMIN_ONLY', 'Only admin accounts have a password.')` for a non-admin. Remove the lookup/signup code paths listed above.
- [ ] **Step 4: Run** `pnpm test` → all pass.
- [ ] **Step 5: Commit** `feat(backend): restrict password login to admins`

### Task 3: Teacher management (backend)

**Files:**
- Modify: `backend/src/accounts/rules.js`, `rules.test.js`
- Modify: `backend/src/accounts/accounts.js`, `accountsManagement.test.js`
- Modify: `backend/src/routes/accounts.js`

**Interfaces:**
- Produces:
  - `canChangeRole({ actorId, target, role, adminCount }) -> null | 'INVALID_ROLE' | 'CANNOT_CHANGE_OWN_ROLE' | 'ACCOUNT_PROTECTED' | 'LAST_ADMIN'` (rules.js; checked in that order; `role` must be `student` or `teacher`; `LAST_ADMIN` when target is admin and `adminCount <= 1`).
  - `addTeacher(prisma, { name, email }) -> PublicUser` and `changeRole(prisma, actorId, targetId, role) -> PublicUser` (accounts.js).
  - `POST /api/accounts/teachers` → 201 + user; `PATCH /api/accounts/:id/role` → 200 + user. Both `requireAdmin`.
- Status codes: `INVALID_ROLE` 400, the other refusals 409, unknown id 404 (`ACCOUNT_NOT_FOUND`).

- [ ] **Step 1: Write failing tests**
  - rules.test.js: one test per `canChangeRole` outcome (each refusal + student→teacher, teacher→student and admin→teacher with 2 admins returning null).
  - accountsManagement.test.js:
    - `addTeacher` creates a passwordless `teacher` with the normalized email;
    - `addTeacher` on an existing student promotes it and keeps its id and name;
    - `addTeacher` on an existing teacher or admin rejects `{ status: 409, code: 'EMAIL_TAKEN' }`;
    - `addTeacher` with a bad email or empty name rejects 400 (`INVALID_EMAIL` / `INVALID_NAME`);
    - `changeRole` admin→teacher deletes that account's sessions (`findSessionByToken` returns null for a token made before);
    - `changeRole` refuses the base admin (`ACCOUNT_PROTECTED`) and yourself (`CANNOT_CHANGE_OWN_ROLE`).
- [ ] **Step 2: Run** `pnpm test` → fail.
- [ ] **Step 3: Implement** `canChangeRole`, `addTeacher`, `changeRole`; refusal messages in a map like `DELETE_REFUSALS`. Promotion and role change run in a `$transaction` with `session.deleteMany({ where: { userId } })`. Add the two routes with `parseId` / `sendAccountError` like the existing ones.
- [ ] **Step 4: Run** `pnpm test` → all pass.
- [ ] **Step 5: Commit** `feat(backend): let admins manage teachers`

### Task 4: Microsoft sign-in flow (backend)

**Files:**
- Create: `backend/src/accounts/microsoft.js`, `backend/src/accounts/microsoft.test.js`
- Modify: `backend/src/accounts/rules.js`, `rules.test.js`
- Modify: `backend/src/accounts/accounts.js`, `accounts.test.js`
- Modify: `backend/src/routes/auth.js`
- Modify: `backend/.env.example`, `DEVELOPERS.md` (env table, dev accounts: seeded students can no longer sign in, auth endpoints table, Entra app registration steps with both redirect URIs)

**Interfaces:**
- Consumes: `startSession` (Task 2), `normalizeEmail`, `nameFromEpitechEmail`.
- Produces (microsoft.js):
  - `readConfig(env) -> { tenantId, clientId, clientSecret, appUrl, redirectUri } | null` (null if any of the four vars is missing; `appUrl` without trailing slash).
  - `createPendingStore({ ttlMs = 600000, now = Date.now }) -> { add({ nonce, verifier }) -> state, take(state) -> { nonce, verifier } | null }`. `take` deletes the entry; expired entries return null. `state`, `nonce`, verifier: `randomBytes(32).toString('base64url')`.
  - `codeChallenge(verifier) -> string`: SHA-256, base64url.
  - `authorizeUrl(config, { state, nonce, challenge }) -> string`: `https://login.microsoftonline.com/<tenantId>/oauth2/v2.0/authorize` with the parameters in Global Constraints plus `client_id`, `response_type=code`, `redirect_uri`, `state`, `nonce`.
  - `exchangeCode(config, { code, verifier }, fetchFn = fetch) -> claims`: POST form-urlencoded to `.../<tenantId>/oauth2/v2.0/token` (`client_id`, `client_secret`, `grant_type=authorization_code`, `code`, `redirect_uri`, `code_verifier`, `scope`); non-2xx throws; returns the decoded payload of `id_token` (middle segment, base64url JSON).
  - `checkClaims(claims, { clientId, tenantId, nonce, now }) -> boolean`: `aud === clientId`, `tid === tenantId`, `iss === 'https://login.microsoftonline.com/<tenantId>/v2.0'`, `nonce` matches, `exp * 1000 > now`.
  - `usernameFromClaims(claims) -> string`: normalized `preferred_username` only, else `''` (was `emailFromClaims`; changed after a security review, nOAuth).
  - `callbackFailure(query) -> null | 'MICROSOFT_CANCELLED' | 'MICROSOFT_FAILED'`: `access_denied` → cancelled, any other `error` or a missing `code`/`state` → failed.
- Produces (rules.js): `microsoftSignInKind(existingUser, email) -> 'login' | 'create' | 'ADMIN_USE_PASSWORD' | 'NOT_EPITECH_ACCOUNT'` (unknown user + email not ending in `@epitech.eu` → `NOT_EPITECH_ACCOUNT`).
- Produces (accounts.js): `loginWithMicrosoft(prisma, { email, name }) -> { token, user }`; refusals throw `AccountError(403, code, message)`; a created student is named `name.trim() || nameFromEpitechEmail(email) || email`.
- Routes: `GET /api/auth/microsoft` (302 to Microsoft, or to `/login?error=MICROSOFT_NOT_CONFIGURED`); `GET /api/auth/microsoft/callback` → 302 to `/login/callback` with the token in a 60 s HttpOnly cookie, picked up by `POST /api/auth/microsoft/session` (cookie handoff, changed after a security review), or to `/login?error=<CODE>`. These redirects are relative: the browser reaches `/api` through the app's own origin (Vite proxy), so `APP_URL` is only needed for `redirect_uri`. Codes: `MICROSOFT_NOT_CONFIGURED`, `MICROSOFT_CANCELLED`, `MICROSOFT_FAILED`, `MICROSOFT_STATE_INVALID`, `ADMIN_USE_PASSWORD`, `NOT_EPITECH_ACCOUNT`. Any unexpected error → `MICROSOFT_FAILED` (logged with `console.error`, never sent to the browser).

- [ ] **Step 1: Write failing tests** (microsoft.test.js unless noted)
  - `readConfig` returns null when one var is missing and builds `redirectUri` from `APP_URL` with a trailing slash.
  - `take` returns the entry once, then null; returns null after `ttlMs` with an injected `now`.
  - `codeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')` equals `'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'` (RFC 7636 example).
  - `authorizeUrl` contains `prompt=select_account`, `code_challenge_method=S256` and the tenant in the path.
  - `exchangeCode` with a stubbed `fetchFn` returns the decoded claims and sends `code_verifier`; throws on a 400 response.
  - `checkClaims`: true for valid claims; false for wrong `aud`, wrong `tid`, wrong `nonce`, expired `exp`.
  - `usernameFromClaims` ignores `email` and lowercases `preferred_username`.
  - `callbackFailure`: `{ error: 'access_denied' }` → `MICROSOFT_CANCELLED`; `{ error: 'x' }` → `MICROSOFT_FAILED`; `{ code: 'c' }` without state → `MICROSOFT_FAILED`; `{ code, state }` → null.
  - rules.test.js: each `microsoftSignInKind` outcome (existing student, existing teacher → login; admin → `ADMIN_USE_PASSWORD`; unknown `@epitech.eu` → create; unknown `@gmail.com` → `NOT_EPITECH_ACCOUNT`).
  - accounts.test.js: `loginWithMicrosoft` logs in an existing teacher with that role; creates a student named from the claim; refuses an admin with 403 `ADMIN_USE_PASSWORD`.
- [ ] **Step 2: Run** `pnpm test` → fail.
- [ ] **Step 3: Implement** microsoft.js, `microsoftSignInKind`, `loginWithMicrosoft`, the two routes (one module-level `createPendingStore()` in `routes/auth.js`; config read per request with `readConfig(process.env)`), `.env.example` and `DEVELOPERS.md`.
- [ ] **Step 4: Run** `pnpm test` → all pass.
- [ ] **Step 5: Commit** `feat(backend): sign students and teachers in with Microsoft`

### Task 5: Login page and callback (frontend)

**Files:**
- Modify: `frontend/src/api.js`
- Modify: `frontend/src/pages/Login.jsx`
- Create: `frontend/src/pages/LoginCallback.jsx`
- Create: `frontend/src/components/auth/MicrosoftButton.jsx`
- Create: `frontend/src/components/auth/AdminPasswordForm.jsx` (replaces `PasswordStep.jsx`: email + password in one form)
- Delete: `frontend/src/components/auth/EmailStep.jsx`, `SignupStep.jsx`, `PasswordStep.jsx`
- Modify: `frontend/src/App.jsx` (route `/login/callback`, outside `RequireUser`)

**Interfaces:**
- Consumes: backend redirects and error codes from Task 4.
- Produces (api.js): `MICROSOFT_LOGIN_URL = '/api/auth/microsoft'`; `api.finishMicrosoftLogin() -> user` (POSTs `/auth/microsoft/session`, saves `{ token, user }`; replaced `loginWithToken` after the security review). Removes `api.lookupEmail`, `api.signup`.

- [ ] **Step 1: Implement api.js changes.**
- [ ] **Step 2: Implement the Login page.** Main column: eyebrow "Sign in", title, `MicrosoftButton` (an `<a href={MICROSOFT_LOGIN_URL}>` styled as a large pill button with `ButtonNub`, label "Sign in with Microsoft", hint "Use your Epitech account"), the error message for `?error=` above it, and a text link "Admin? Sign in with a password" that swaps in `AdminPasswordForm` (with a "Back" link and the static hint "Students and teachers sign in with Microsoft."). Messages keyed by code in `Login.jsx`; unknown code → "Sign-in failed. Try again." Keep the brand panel and the join code hint.
- [ ] **Step 3: Implement `LoginCallback`.** On mount, call `api.finishMicrosoftLogin()` once (a `useRef` guard: React StrictMode runs effects twice and the cookie is single-use), then `globalThis.location.assign("/")`. While waiting show "Signing you in..."; on failure show the error and a link back to `/login`. (Changed from the token-in-fragment version after a security review.)
- [ ] **Step 4: Run** `pnpm build` (in `frontend/`) → succeeds; `grep -rn "lookupEmail\|signup" frontend/src` → nothing.
- [ ] **Step 5: Commit** `feat(frontend): sign in with Microsoft`

### Task 6: Teacher role in the UI (frontend)

**Files:**
- Create: `frontend/src/lib/roles.js`
- Modify: `frontend/src/App.jsx`, `components/Sidebar.jsx`, `components/AppShell.jsx`
- Modify: `components/accounts/RoleBadge.jsx`, `RoleFilter.jsx`, `AccountsTable.jsx`, `pages/admin/Accounts.jsx`
- Create: `components/accounts/NewTeacherModal.jsx` (name + email), `components/accounts/ChangeRoleModal.jsx`
- Modify: `pages/Account.jsx` (`ChangePasswordForm` only for admins)
- Modify: `api.js` (`addTeacher`, `changeRole`)

**Interfaces:**
- Consumes: `POST /accounts/teachers`, `PATCH /accounts/:id/role` (Task 3).
- Produces: `isStaff(user) -> boolean`, `isAdmin(user) -> boolean`, `ROLE_LABELS = { admin: 'Admin', teacher: 'Teacher', student: 'Student' }` (lib/roles.js); `api.addTeacher({ name, email })`, `api.changeRole(id, role)`.

- [ ] **Step 1: Staff routing.** `App.jsx` uses `isStaff(user)` for the admin route set; the `/accounts` route only when `isAdmin(user)`. Sidebar and AppShell use `isStaff`; the "Manage / Accounts" nav group only for admins; user card shows `ROLE_LABELS[user.role]`.
- [ ] **Step 2: Accounts page.** Header gets a second button "Add teacher" (opens `NewTeacherModal`, built like `NewAdminModal` without password). `RoleFilter` gets "Teachers" with its count (`roleCounts` counts each role). `RoleBadge` uses `ROLE_LABELS` and a distinct badge variant for teachers. `ROLE_HINTS.teacher = 'Runs workshops, signs in with Microsoft'`, `student` hint becomes `'Signs in with Microsoft'`. Row actions: "Change role" (opens `ChangeRoleModal`: target role is teacher for students and admins, student for teachers; shows the backend error) for any account that is not you and not protected; "Reset password" only on admin rows. Footnote: "Students sign in with Microsoft. Teachers are added here. The base admin can't be deleted."
- [ ] **Step 3: My account.** Render `ChangePasswordForm` only when `isAdmin(user)`.
- [ ] **Step 4: Run** `pnpm build` → succeeds.
- [ ] **Step 5: Commit** `feat(frontend): add teacher management to accounts`

### Manual click-through (after Task 6, needs a configured Entra app)

- Microsoft login as an unknown Epitech account → student created, lands on the student home.
- Admin adds that email as teacher → the student is logged out; next Microsoft login lands on the staff home, no Accounts nav, `/accounts` shows 404, `GET /api/accounts` answers 403.
- Cancel on the Microsoft page → login page shows the cancelled message. Reload `/api/auth/microsoft/callback?...` → "state invalid" message.
- Admin password login works; a student email in the password form shows the generic "Wrong email or password" error, and the form always shows the static hint "Students and teachers sign in with Microsoft."
- Admin → teacher on a second admin works; on the base admin and on yourself the backend error shows.
- Without the Microsoft env vars: the button leads back to the login page with the "not configured" message, admin login still works.
- Check claims of a real student and a real staff account (spec section "To verify before going live").
