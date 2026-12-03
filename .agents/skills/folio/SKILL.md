---
name: folio
description: Implement, review, and maintain the Folio note management system using its required stack, API validation, resilient editing flows, integration tests, and development documentation. Use for work on Folio, not unrelated note applications.
---

# Folio project skill

## Stack

- Use Vue 3 Composition API with `<script setup>`, JavaScript, Vite, and Tailwind CSS for the frontend.
- Use Express 5 and Node.js built-in `node:sqlite` with a file-backed database for the backend.
- Use Docker multi-stage containerization for deployment, with persistent storage mounted at `/data`. Keep SQLite data outside the container's disposable filesystem.

## API integrity

- Validate requests on the server: trimmed titles must contain 1–120 characters; content must be text, contain non-whitespace content, and be at most 20,000 characters.
- Use parameterized SQL for all mutations. Return useful validation errors without exposing internal errors to clients.

## UX resilience

- Provide explicit loading, empty collection, and error states. Include retry buttons for failed operations while preserving user input.
- Protect unsaved changes with an application-owned dialog. Use custom confirmation dialogs for deletion and discarding edits; never call raw browser `alert()` or `confirm()`.
- Give dialogs accessible names, keyboard focus management, and clear cancel/confirm actions. Prevent duplicate submissions while writes are pending.

## Testing and verification

- Maintain automated API integration tests covering the full create/read/update/delete lifecycle with a disposable temporary database. Verify validation failures and persistence after reopening the database. Clean up test resources.
- Run the API integration suite and production build after relevant implementation changes. Verify changed user flows and responsive behavior in the browser when available.
- For deployment changes, verify the health endpoint and persistence across container replacement. Distinguish checks actually run from checks the environment could not support.

## Documentation

- Record major architectural decisions, their reasons, and material deployment limitations in the project `README.md`.
- Keep the Development Process history accurate: record actual AI prompts or instructions, resulting output, modifications or verification, and why changes were made. Do not invent prompt history.

## Applying these standards

Read the existing source and README before changes. Treat the stack and workflows above as the target requirements; do not assume existing code already complies. Scope migrations and fixes to the requested work, and report any remaining gaps accurately.
