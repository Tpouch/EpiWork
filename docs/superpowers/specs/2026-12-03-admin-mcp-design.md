# MCP d'édition des workshops pour les admins (design)

Date : 2026-12-03 · Branche : `worktree-feat-admin-mcp`

## Intention

Permettre à un admin EpiWork de créer et de modifier des workshops depuis Claude (claude.ai ou
Claude Desktop), en ajoutant EpiWork comme « connecteur personnalisé ». L'admin dit par exemple
« crée un workshop Git en 4 sections » et Claude écrit directement dans EpiWork.

Un rôle « prof » géré par les admins viendra plus tard. Pour l'instant, seul le rôle `admin`
existant y a accès.

## Objectifs

- Un endpoint MCP distant, `/api/mcp`, servi par le backend Express existant.
- Une connexion par OAuth : à l'ajout du connecteur, une page de connexion EpiWork s'ouvre, l'admin
  saisit son email et son mot de passe, et le connecteur est branché.
- Des outils pour lire, créer et modifier les workshops, sections, étapes (avec indice, solution et
  question) et pages de doc, en respectant les mêmes règles que l'interface web.

## Non-objectifs

- Le rôle « prof » et sa gestion.
- La suppression d'un workshop entier, son lancement, le pilotage d'une session ou des runs.
- Les versions de workshop (brouillon modifiable + version figée au lancement) : projet séparé,
  prévu après celui-ci, valable pour le web et le MCP.
- L'envoi d'images (uploads).
- Toute modification du frontend React.

## Anti-objectifs (échec même si « ça marche »)

- Un compte `student` qui obtient un accès en écriture via le MCP.
- Un ordre des étapes cassé : `completeStep` déverrouille `order + 1`, donc l'ordre doit rester
  exactement 1..n.
- Un mot de passe ou un jeton qui apparaît dans les logs ou dans les réponses.
- Un jeton de session envoyé à une application qui n'est pas Claude.
- La version d'un workshop actif (vue par les étudiants) modifiée par le MCP.

## Approches envisagées

| Approche | Pour | Contre |
|---|---|---|
| A. Serveur MCP local (stdio) qui appelle l'API HTTP | Aucun changement backend, très court | Node à installer chez chaque admin, pas utilisable sur claude.ai |
| **B. Endpoint MCP dans Express + OAuth (choisie)** | Rien à installer, utilisable depuis claude.ai / Desktop | Flux OAuth à construire, changements backend |
| B'. Endpoint MCP avec un jeton Bearer collé à la main | Trois fois moins de code | Claude Code seulement, pas claude.ai |

Choix de l'utilisateur : B, avec OAuth (usage visé : claude.ai / Claude Desktop).
Écartée d'office : un serveur local qui écrirait directement en base via Prisma, parce qu'il
contourne l'authentification et ne marche que sur la base locale.

## Design

### Transport

- `@modelcontextprotocol/sdk` v1 (1.32.x, export CommonJS, contient encore `mcpAuthRouter`). La v2
  a déplacé la partie « serveur d'autorisation » dans un paquet `server-legacy` marqué obsolète :
  la v1 est plus simple pour ce POC.
- Streamable HTTP **sans état** : un `McpServer` et un transport neufs par requête
  (`sessionIdGenerator: undefined`), monté sur `app.all('/api/mcp', bearerAuth, handler)`.

### Authentification (OAuth 2.1 + PKCE, via `mcpAuthRouter` du SDK)

Fournisseur OAuth maison, dans `src/mcp/oauth.js` :

- **Inscription des clients** (Dynamic Client Registration, utilisée par claude.ai) : les clients
  sont stockés en base dans une nouvelle table `OAuthClient`, pour survivre aux redémarrages.
  **Liste blanche** (décision de l'utilisateur) : chaque `redirect_uri` doit avoir pour origine
  `https://claude.ai` ou `https://claude.com`, ou être `http://localhost` / `http://127.0.0.1`
  (n'importe quel port, pour Claude Code). Sinon, l'inscription est refusée.
- **`authorize`** : renvoie une petite page HTML (email + mot de passe) servie par Express, avec les
  paramètres OAuth en champs cachés. La page affiche le nom du client (`client_name`) et l'hôte de
  son `redirect_uri` (« Claude (claude.ai) demande l'accès à EpiWork »). Les admins gardent la
  connexion email + mot de passe (décision de l'utilisateur). Le formulaire poste sur une route backend qui :
  1. appelle `login()` existant (`accounts/accounts.js`) ;
  2. si le compte n'est pas `admin`, ferme aussitôt la session créée (`logout`) et réaffiche le
     formulaire avec une erreur ;
  3. sinon, crée un code d'autorisation à usage unique qui garde le jeton de session, le client, le
     `code_challenge` et le `redirect_uri`, puis redirige vers le `redirect_uri` de Claude.
- **Codes d'autorisation** : en mémoire (une `Map`, durée de vie de 5 minutes, effacés à l'usage).
  Ils durent quelques secondes en pratique, la base est inutile ici.
- **Jeton d'accès** : c'est une `Session` EpiWork ordinaire. Pas d'expiration ni de refresh token,
  comme les sessions web actuelles. Changer son mot de passe ou supprimer le compte coupe donc
  aussi l'accès MCP, parce que ces actions effacent déjà les sessions.
- **`verifyAccessToken`** : `findSessionByToken`, puis refus si le rôle n'est pas `admin`. Le rôle
  est revérifié à chaque requête, donc rétrograder un admin coupe son accès immédiatement.

### Outils MCP (`src/mcp/tools.js`)

| Outil | Effet | Réutilise |
|---|---|---|
| `list_workshops` | id, titre, slug, icône, actif, nombre de sections/étapes | — |
| `get_workshop` | un workshop complet : sections, étapes (tous les champs), pages de doc | — |
| `create_workshop` | titre, description, icône | `isValidIcon` (recopiée, la route n'est pas touchée) |
| `update_workshop` | titre, description, icône, slug | `parseSlug` |
| `add_section` / `rename_section` / `delete_section` | `add_section` accepte le titre et le contenu de la première étape (sinon « New sub step » vide) | `createSection`, `deleteSection` |
| `add_step` | dans une section, avec titre et contenu optionnels | `createStepInSection` |
| `update_step` | contenu, indice, solution, question, flag | `checkFields` |
| `delete_step` | | `deleteStep` |
| `add_doc_page` / `update_doc_page` / `delete_doc_page` | | logique de `routes/docs.js` |

- **Workshop actif = lecture seule** (décision de l'utilisateur, en attendant les versions) : tout
  outil d'écriture retrouve le workshop concerné (directement, ou via la section, l'étape ou la page
  de doc) et refuse si `isActive` vaut vrai, avec le message « Ce workshop est en cours : les
  modifications seront possibles après la session. ». Ce refus sera retiré par le projet
  « versions ».
- Les outils de suppression portent l'annotation `destructiveHint`, ce qui pousse claude.ai à
  demander confirmation à l'admin.
- Les erreurs (validation, introuvable, slug déjà pris) reviennent comme résultat d'outil
  `isError` avec le message lisible, jamais avec une trace.
- Le contenu des étapes est du Markdown, comme dans l'éditeur. La description de `update_step`
  explique les types de questions acceptés (repris de `checkFields`).

### Routage et configuration

- Nouvelle variable d'environnement `PUBLIC_URL` (ex. `https://epiwork.devgoblin.fr`), qui sert
  d'émetteur OAuth et d'URL de ressource. À documenter dans `DEVELOPERS.md`. Le `.env` n'est pas
  touché.
- `mcpAuthRouter` sert ses routes à la racine (`/.well-known/oauth-authorization-server`,
  `/.well-known/oauth-protected-resource/...`, `/authorize`, `/token`, `/register`). Or, en ligne,
  c'est `vite preview` qui reçoit tout et ne relaie que `/api` au backend. **Il faut donc ajouter
  ces chemins au proxy de `frontend/vite.config.js`.**

## Ce qui demande ton accord (règles du CLAUDE.md)

1. **Dépendances** : `@modelcontextprotocol/sdk` et `zod` dans `backend/`.
2. **Schéma Prisma** : un modèle `OAuthClient` (`clientId`, `clientSecret?`, `metadata` en JSON
   texte, `createdAt`) et sa migration. Sans lui, il faudrait rebrancher le connecteur après chaque
   redémarrage du serveur.
3. **Configuration** : proxy supplémentaire dans `frontend/vite.config.js`.

## Tests (Jest)

- Fournisseur OAuth : refus des non-admins (à la connexion et dans `verifyAccessToken`), code à
  usage unique, code expiré, code présenté par un autre client ou avec un autre `redirect_uri`,
  inscription refusée pour un `redirect_uri` hors liste blanche.
- Garde « workshop actif » : refus pour chaque type de cible (workshop, section, étape, doc).
- Outils : validation des entrées et appel du bon helper, avec Prisma et les helpers simulés.
- Vérification manuelle : ajout du connecteur dans claude.ai sur une instance accessible en HTTPS,
  connexion, puis création d'un workshop complet et contrôle dans l'interface web.

## Écarts avec le CLAUDE.md à connaître

- Il n'y a pas de `src/app.js` : l'app est dans `src/index.js`, qui n'appelle `listen()` que sous
  `require.main`. On y monte le routeur MCP comme les autres.
- Il n'y a pas de gestionnaire d'erreurs central et les routes renvoient `{ error: "texte" }`. Le
  MCP n'en dépend pas : ses erreurs sont des résultats d'outil `isError`.
- Le worktree `feat-microsoft-login` (autre agent) ajoutera aussi une migration : merger une branche,
  puis rebaser l'autre et régénérer sa migration.

## Laissé au développeur

- Le découpage exact des fichiers sous `src/mcp/`.
- Les petites duplications avec les routes existantes (validation du titre, renumérotation des
  docs) : on les accepte au deuxième usage, on extrait au troisième, selon le CLAUDE.md. Les routes
  existantes ne sont pas refactorées, pour éviter des conflits avec l'autre agent.
