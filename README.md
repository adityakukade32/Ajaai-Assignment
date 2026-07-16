# Ajaai Docs | AI-Native Collaborative Document Editor

Ajaai Docs is a lightweight, responsive, full-stack collaborative document editor inspired by Google Docs, built using **Next.js (App Router)**, **SQLite (via `better-sqlite3`)**, and the headless rich-text editor engine **TipTap**.

## Tech Stack & Architecture

- **Framework**: Next.js 14 (App Router)
- **Editor Engine**: TipTap (StarterKit + Underline extensions)
- **Database**: SQLite (file-based database using `better-sqlite3`)
- **Icons**: Lucide React
- **Styles**: Custom CSS Modules (responsive design, dark mode theme, glassmorphic styling)
- **Testing Suite**: Vitest + JSDOM

---

## Features

### 1. Document CRUD
- **Create**: Generate new documents initialized as `"Untitled Document"` with a standard empty paragraph template.
- **Read & Reopen**: Document lists and details load dynamically and survive browser refreshes.
- **Update**: Live title editing and rich text formatting (Bold, Italic, Underline, Headings H1-H3, bullet points, and ordered lists).
- **Auto-save**: Content updates automatically save to the SQLite database with a 2-second debounce timer on change, or immediately on editor blur.
- **Delete**: Permitted only for the document owner.

### 2. File Import / Ingestion
- Upload `.txt` and `.md` files.
- The system automatically parses headers (`#`, `##`, `###`), list points (`-`, `*`), numbered points (`1.`), and paragraphs, mapping them into a lossless TipTap JSON structure.
- Imports automatically create a new editable document with the file name (excluding extension) as the document title.

### 3. Sharing Model
- Displays owner details for every document.
- Open the **Share Modal** from any document page to enter collaboration emails.
- Add permissions:
  - **Can Edit (Read/Write)**: Full access to modify content and title.
  - **View Only (Read-Only)**: Read-only editor mode with save actions disabled and a header warning banner.
- Users can view the shared lists. Owners have exclusive access to **Revoke Sharing** to remove collaborators.
- Sectioned landing dashboard: "My Documents" and "Shared With Me" with distinct visual permission badges.

### 4. Seeded Authentication
- Auth is mocked to speed up evaluation. Seeded users:
  - `alice@test.com` (Alice)
  - `bob@test.com` (Bob)
  - `charlie@test.com` (Charlie)
- Enter your email or click a demo profile button on the login screen to sign in instantly. Session is maintained in client `localStorage` and sent in headers (`x-user-id` and `Authorization`).

---

## Database Schema

SQLite schema initialized on app startup:

```sql
-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Documents Table
CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT DEFAULT '', -- Stringified TipTap JSON
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Sharing Table
CREATE TABLE IF NOT EXISTS shares (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  document_id INTEGER NOT NULL,
  shared_with_user_id INTEGER NOT NULL,
  permission TEXT DEFAULT 'edit', -- 'view' or 'edit'
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(document_id, shared_with_user_id),
  FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
  FOREIGN KEY (shared_with_user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

---

## Getting Started

### 1. Prerequisites
- Node.js 18.x or 20.x
- npm

### 2. Installation
Clone the repository, navigate to the directory, and install dependencies:
```bash
npm install
```

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Running Automated Tests

Run the Vitest suite covering user seeds, document CRUD, and permission sharing limits:
```bash
npm run test
```
