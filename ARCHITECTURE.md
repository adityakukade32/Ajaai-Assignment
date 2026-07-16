# Architecture Design Document

This document describes the architectural priorities, technology selections, and trade-offs made during the design and build of the Ajaai Docs application.

---

## Technical Stack Selection

### 1. Next.js 14 (App Router)
- **Why**: Standardizes client-side pages and server-side API routes within a single code base. Enables API routes to connect directly to the local SQLite database without requiring a separate Express or Koa backend instance.
- **Trade-off**: Next.js route handlers run in serverless contexts in production. While SQLite works perfectly on disk in single-server containers or local developer machines, hosting on serverless platforms (like Vercel) requires a persistent network-attached database (like PostgreSQL or Cloud SQL) since the serverless disk is read-only or ephemeral. SQLite was prioritized here for **speed of local evaluation and zero developer setup**.

### 2. SQLite (`better-sqlite3`)
- **Why**: SQLite is a zero-configuration, serverless, file-based database. Using the synchronous `better-sqlite3` driver offers high-throughput, low-latency queries compared to async drivers, running tables inside a local file (`database.sqlite`).
- **Optimization**: The database module operates with WAL (Write-Ahead Logging) mode enabled (`db.pragma('journal_mode = WAL')`) to maximize concurrency for read and write operations.

### 3. TipTap Rich-Text Editor
- **Why**: A headless editor wrapper around ProseMirror. Standard rich text editors (like Quill or CKEditor) come with rigid UI themes. TipTap provides only logic hooks, allowing us to build a custom toolbar and paper editor container styled with custom CSS.
- **Extensions**:
  - `StarterKit`: Standard styles (bold, italic, headings level 1-3, bullet lists, ordered lists, code blocks, undo, redo).
  - `Underline`: Included explicitly as it is not part of TipTap's default starter kit.

---

## Data Model & Serialization

Document contents are saved as **JSON strings** in the database rather than HTML markup:
- **Safety**: Storing structural JSON mitigates XSS (Cross-Site Scripting) vectors, as the frontend renders nodes programmatically.
- **Mappability**: Simplifies file ingestion. Converting imported `.txt` or `.md` files to a JSON structure is easier than generating valid HTML syntax.
- **Schema**:
  - `users`: Primary key `id`, indexable `email`.
  - `documents`: Stores `content` (stringified JSON) and `owner_id`.
  - `shares`: Combines `document_id` and `shared_with_user_id` as a `UNIQUE` index. This index prevents duplicate shares while supporting `ON CONFLICT DO UPDATE` to toggle permissions.

---

## Authorization & Security Controls

Because real authentication was out of scope, a **Mocked Authentication Header Model** was built:
1. Client logs in with email, saving `user` profile and a mock token in `localStorage`.
2. Every frontend API call includes custom headers:
   - `x-user-id`: Identifies the user profile.
   - `Authorization: Bearer mock-jwt-token-<id>`: Emulates JWT tokens.
3. Every CRUD endpoint runs database permission validation:
   - **Delete**: Queries `documents` table to verify `owner_id === request.userId`.
   - **Update**: Queries `shares` table to confirm permission is `'edit'` OR verifies ownership.
   - **Read**: Toggles editor input fields to `editable: false` (read-only) if permission is `'view'`.

---

## Scope Cuts & Future Roadmap

To ship a high-quality MVP in under 6 hours, several features were cut, which can be prioritized in the next sprint:

1. **Production-Ready DB**: Migrate to PostgreSQL/MySQL for serverless deployments on platforms like Vercel (avoiding SQLite ephemeral storage wipes).
2. **Real-time Collaboration**: Integrate `Y.js` or `Automerge` via WebSockets (or Liveblocks) to support collaborative cursors, multi-user edits, and conflict-free replicated data types (CRDTs).
3. **Audit Log & Version History**: Keep snapshot tables of content versions, tracking edits by user ID to support revision restores.
4. **Comments & Mentions**: Store comment threads aligned with specific text selections in the editor.
