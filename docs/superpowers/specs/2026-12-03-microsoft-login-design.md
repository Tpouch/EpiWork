# Microsoft login for students and teachers

Date: 2026-12-03. Status: draft, waiting for approval.

## Intent

Students and teachers sign in with their Epitech Microsoft account instead of an
email and a password made up for EpiWork. Admins keep email + password, so the
app stays reachable even if Microsoft is misconfigured or down.

At the same time a new **teacher** role appears: same rights as an admin
(create, edit, launch and run workshops, history, checker), except managing
accounts. Admins maintain the list of teachers.

## Goals

- "Sign in with Microsoft" is the only way in for students and teachers.
- Email + password is the only way in for admins.
- Role `teacher`: every admin screen and route except account management.
- Admins add a teacher by email, and can switch an existing account between
  student and teacher (Epitech teaching assistants are often students).
- First Microsoft login of an unknown Epitech account creates a student account,
  as the current signup does.

## Non-goals

- No Microsoft login for admins, no password fallback for students/teachers.
- No role sync from Microsoft groups or app roles: the teacher list lives in EpiWork.
- No Microsoft Graph calls, no profile photo, no single sign-out from Microsoft.
- No Prisma schema change, no migration.

## Anti-goals (would be a failure even if it "works")

- A Microsoft account outside the Epitech tenant gets in.
- An admin locked out because the Microsoft side is broken.
- A teacher reaching account management, by UI or by direct API call.

## Constraints

- No new dependency (KISS rule of the project): `fetch` + `node:crypto` only.
- An app registration in Microsoft Entra ID (Epitech tenant) is required:
  tenant id, client id, client secret, redirect URI
  `<APP_URL>/api/auth/microsoft/callback`. The user confirmed it will be obtained.
- `role` is already a free `String` and `passwordHash` is already optional, so
  teachers and Microsoft-only accounts need no schema change.

## Approaches considered

1. **Hand-written authorization code flow on the backend (picked).** The backend
   redirects to Microsoft, receives the code, exchanges it server-to-server for
   the id token, then creates the usual EpiWork session. About 80 lines, no
   dependency. The id token comes straight from Microsoft's token endpoint over
   TLS, so OIDC allows skipping its signature check (OIDC Core 3.1.3.7).
2. `openid-client` on the backend: same flow, the library handles state, PKCE and
   checks. More robust, one dependency. Easy to switch to later, same routes.
3. MSAL in the browser + `jose` on the backend to verify the token: two
   dependencies and the logic split across front and back. Rejected.

## Design

### Roles

- Values: `student`, `teacher`, `admin`.
- Backend middleware: `requireStaff` (admin or teacher) replaces `requireAdmin`
  on every route except `/accounts*`, which keeps `requireAdmin`.
  `routes/docs.js` (`user.role === 'admin'`) uses the same staff check.
- `role === 'student'` checks (joining a workshop, student lists in progress)
  stay as they are: teachers are not students.
- One pure helper `isStaff(role)` in `accounts/rules.js`, used by the middleware
  and the docs route.

### Microsoft flow (backend, `routes/auth.js` + a small `accounts/microsoft.js`)

1. `GET /api/auth/microsoft`: create `state`, `nonce` and a PKCE verifier, keep
   them in an in-memory `Map` for 10 minutes (single process POC; a restart
   only means "try again"), redirect 302 to
   `https://login.microsoftonline.com/<TENANT>/oauth2/v2.0/authorize` with
   `scope=openid profile email`, `response_mode=query`, `code_challenge` (S256)
   and `prompt=select_account` (decided: on shared lab machines the next
   student must not be signed in silently as the previous one).
2. `GET /api/auth/microsoft/callback?code&state`: take and delete the pending
   entry for `state` (unknown or expired: error), POST the code + verifier +
   client secret to the token endpoint, decode the id token payload, check
   `aud` = client id, `tid` = tenant id, `nonce`, `exp`.
3. Identity = `preferred_username` (the UPN) only, normalized (lowercase, trimmed); no `email` fallback. The `email` claim is editable and, for guests, is the invited address (nOAuth), while a member UPN must be on a tenant-verified domain. (Changed after an automated security review; storing the immutable `oid` would be the durable fix but needs a schema migration.)
4. Decide (pure function, unit tested):
   - existing `admin` → refused (`ADMIN_USE_PASSWORD`);
   - existing `student` or `teacher` → log in with that account;
   - unknown with an `@epitech.eu` email → create a `student`, name from the
     `name` claim, falling back to `nameFromEpitechEmail`;
   - unknown with any other email → refused (`NOT_EPITECH_ACCOUNT`). Guests
     invited into the tenant carry the same `tid`, so the tenant check alone is
     not enough. (Builder call, from the builder check.)
5. Start the usual session (`startSession`), put its token in a 60-second
   HttpOnly cookie (`Path=/api/auth/microsoft`) and redirect to `/login/callback`
   (relative: same origin as the app). That page calls
   `POST /api/auth/microsoft/session`, which reads and clears the cookie and
   returns `{ token, user }`. The token never appears in a URL, and a crafted
   link cannot sign a victim into someone else's account (changed after an
   automated security review: the first version passed the token in the URL
   fragment). On any failure redirect to `/login?error=<CODE>`; the login page
   maps codes to messages.
6. The `state` itself is also bound to the browser with an HttpOnly cookie set
   when the flow starts (login CSRF protection).

Claim checks and the user decision are pure functions with Jest tests; the
network part (token exchange) receives `fetch` as a parameter so it can be stubbed.

### Password login

- `POST /api/auth/login` only accepts admins. A student or teacher gets the same
  401 `INVALID_CREDENTIALS` as an unknown email or a wrong password, so the form
  does not reveal which emails have an account. The admin form shows a static
  hint: "Students and teachers sign in with Microsoft." (Changed after an
  automated security review flagged user enumeration.)
- `/auth/lookup` and `/auth/signup` are removed, with `signupKind` and their tests.
- Existing `passwordHash` values of students stay in the database, unused.
- Change password (My account) and reset password (Accounts) only apply to admins:
  the backend refuses them for other roles, the frontend hides them.

### Teacher management (admin only)

- `POST /api/accounts/teachers { name, email }`: the email must be valid;
  unknown → create a `teacher` without password; existing `student` → promote
  to `teacher`; existing `teacher` or `admin` → 409.
- `PATCH /api/accounts/:id/role { role }` with `student` or `teacher`: switch an
  existing account. An admin may be turned into a teacher (decided: existing
  admins who are really teachers), except the base admin (`ACCOUNT_PROTECTED`),
  the last admin (`LAST_ADMIN`) and yourself (`CANNOT_CHANGE_OWN_ROLE`). The
  rule is a pure function in `rules.js`, next to `canDeleteAccount`. Changing a
  role deletes that account's sessions so the new rights apply at once. A former
  admin keeps an unused `passwordHash` and now signs in with Microsoft.
- Deleting a teacher uses the existing delete flow.

### Configuration (`backend/.env.example`, documented there)

`MICROSOFT_TENANT_ID`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `APP_URL`
(e.g. `https://epiwork.devgoblin.fr`). If one is missing, `/api/auth/microsoft`
redirects back with `error=MICROSOFT_NOT_CONFIGURED`; admin login still works.

Local development: no login bypass. The app registration also lists
`http://localhost:5173/api/auth/microsoft/callback` as a redirect URI (Entra
accepts `http://localhost`) and the dev `.env` sets `APP_URL=http://localhost:5173`.
(Builder call, from the builder check: a bypass would be extra scope with
security weight.)

### Frontend

- Login page: one primary button "Sign in with Microsoft" (plain link to
  `/api/auth/microsoft`, full page navigation), a discreet "Admin? Sign in with
  a password" link revealing the email + password form. Error message from
  `?error=` shown above the button. `EmailStep` and `SignupStep` are deleted.
- New route `/login/callback`: reads the token from the fragment, clears it from
  the address bar, fetches `/api/me` with it, saves the session, goes to `/`.
- `api.js`: `loginWithToken(token)`; remove `lookupEmail` and `signup`.
- `role === 'admin'` checks in `App.jsx`, `Sidebar.jsx`, `AppShell.jsx` become a
  staff check; the Accounts route and nav item stay admin only.
- Accounts page: "Add teacher" modal (name + email), a role change row action
  (student ↔ teacher, admin → teacher), role filter and badge with `Teachers`.
- My account: change password card only for admins.

## Left to the builder

- Exact file split inside `accounts/` and `components/auth/`.
- Wording of error messages and of the login page copy (English, like the app).
- Sidebar label for teachers ("Teacher").

## To verify before going live

- Log in with a real Epitech student and a real staff account and check that
  the `preferred_username` claim (UPN) is `firstname.lastname@epitech.eu`
  and that both share one tenant id. If not, matching on email must be revisited,
  otherwise existing students would get new empty accounts.

## Needs explicit permission during the build (CLAUDE.md)

- Deleting `EmailStep.jsx`, `SignupStep.jsx` and the signup/lookup code and tests.
- Editing `backend/.env.example`.
