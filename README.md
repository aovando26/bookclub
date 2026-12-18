# Chipmunks Book Club — Contemporary Book Club Website

An editorial, responsive website for a contemporary reading salon, featuring warm archival typography, authentic book covers, smooth scroll reveals, subtle parallax, an interactive reading-progress schedule, a browsable Previous Reads carousel, a backend-ready Contact Us form, and backend-enforced role-based permissions for book ratings.

## Quick Start

Start the zero-dependency Node server (serves static assets + role-based ratings API):

```bash
node server.mjs
```

Then visit `http://127.0.0.1:4173`.

## Role-Based Book Rating Permissions

- **Visitors & non-admin users** have **read-only access** to book ratings (`GET /api/ratings`). Rating edit controls are never rendered in the UI for non-admins, and write requests to the API are rejected server-side (`401 Unauthorized` when unauthenticated, `403 Forbidden` when authenticated as a non-admin member).
- **Administrators** can sign in via the footer **Admin Sign In** link (`POST /api/auth/login`) to submit or update book ratings (`PUT /api/ratings/:bookId`, `POST /api/ratings`, `DELETE /api/ratings/:bookId`), persisted to `data/ratings.json`.
- **Environment variables** (configure for production):
  - `ADMIN_PASSWORD` (local default: `marginalia-admin`, username: `admin`)
  - `MEMBER_PASSWORD` (local default: `marginalia-reader`, username: `reader` — read-only role)

## Updating Books, Schedules & Contact Backend

- **`js/books-data.js`** — Update `currentRead`, `currentRead.schedule`, `currentRead.discussion`, `previousReads`, or `contact.endpoint`.
- **`assets/covers/`** — Store book cover images (2:3 portrait aspect ratio recommended) and point each book's `cover` path to its filename.
- **`data/ratings.json`** — Persistent store for administrator-managed book ratings.
- **Connecting the Contact Form** — Set `contact.endpoint` in `js/books-data.js` (or set the `action` attribute on `#contactForm` in `index.html`). When no endpoint is configured, the form validates input and informs the visitor rather than simulating a successful send.
