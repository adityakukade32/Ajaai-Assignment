# AI Workflow & Tool Usage Note

This document summarizes the AI-assisted workflow, tools, prompts, iterations, and verification steps utilized to build this document editor.

---

## AI Collaboration Approach

This project was built by a pair-programming team composed of a developer and **Antigravity**, a coding assistant. Development followed a clean, step-by-step approach:
1. **Planning**: Established requirements and planned file structures.
2. **Setup Workaround**: Solved the uppercase folder name constraint by creating the initial app in a temporary lowercase folder and transferring files.
3. **Database Layer**: Built and tested the SQLite connection.
4. **Mocked Auth**: Created REST routes for mock-signing user profiles.
5. **Dashboard & Editor**: Built responsive page modules.
6. **File upload**: Wrote a customized text-to-JSON compiler.
7. **Verification**: Executed Vitest test assertions.

---

## Tool Adaptations & Code Modifications

Several changes were adjusted manually or prompted with specific constraints:
- **Project Initializer**: When `npx create-next-app` failed due to directory naming restrictions (directory name `Ajaai-Assignment` contained uppercase letters), we initialized standard files in `temp-app` and moved config items manually.
- **TipTap Headless Rendering**: Configured toolbar active classes (`editor.isActive(...)`) dynamically to bind toggle handlers for `underline`, lists, and headings seamlessly.
- **Custom Markdown Ingestion**: Instead of injecting raw text as a single paragraph block, we wrote a split-line parser in `/api/upload` that maps headings (`#`), list items (`-`, `*`), and numbered lists (`1.`) into TipTap JSON nodes, resulting in a rich text import experience.
- **Save Debounce & Blur Hooks**: Combined auto-saving on text inputs and editor edits into a unified 2-second debounce timer, triggering instant saves on `blur` events so no changes are lost when navigating away.

---

## Verification & Sanity Checks

Quality was checked continuously using both automated and manual techniques:

1. **Automated Test Executions**: Wrote 7 assertions in `tests/database.test.ts` verifying user retrieval, CRUD operations, permission validations, share generation, and share deletions. All tests passed successfully.
2. **Manual Collaboration Testing**:
   - Logged in as Alice, created and edited "Meeting Notes".
   - Shared "Meeting Notes" with Bob as "View Only".
   - Verified Bob's editor loads with the "View Only" warning banner and blocks input.
   - Revoked Bob's share, confirming the document immediately disappeared from Bob's dashboard.
3. **Import Testing**: Uploaded markdown files, verifying they render correct heading styles and list formats upon loading.
