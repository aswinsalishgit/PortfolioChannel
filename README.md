# PortfolioChannel

A quiet, editorial personal website and lightweight publishing archive built with plain HTML, CSS, Vanilla JavaScript, and zero-dependency Vercel serverless functions.

## Architecture

- **Public Website (`public/`)**: Static HTML, CSS, and Vanilla JavaScript. Fetches published content from `/api/public`.
- **Private Admin (`public/admin/`)**: Isolated admin interface for managing projects, writing, notes, settings, and image uploads.
- **Serverless Backend (`api/`)**: Node.js serverless functions using built-in modules only (`crypto`, `fs`, `path`, `fetch`).
- **Content Storage (`content/`)**: Structured JSON files and `content/media/` images stored in GitHub. Because `content/` sits outside `public/`, drafts and private notes are never directly downloadable as static files.

## Content Structure

- `content/site.json`: Name, identity statement, homepage intro, `currently` list, and About page details (`biography`, `story`, `interests`, `currentLearning`, `contactEmail`, `links`).
- `content/projects.json`: Array of projects supporting `title`, `slug`, `shortDescription`, `year`, `status` (`Active`, `Completed`, `Unfinished`), `featured`, `publicationStatus` (`published` / `draft`), `technologies`, `githubUrl`, `liveUrl`, `images`, and reflection fields (`story`, `problem`, `approach`, `decisions`, `challenges`, `lessonsLearned`, `whatIdDoDifferently`).
- `content/writing.json`: Array of articles supporting `title`, `slug`, `date`, `category`, `publicationStatus` (`published` / `draft`), and `content` (plain paragraphs separated by blank lines, with `## ` for headings).
- `content/notes.json`: Chronological notes supporting `id`, `date`, `topic`, `text`, `pinned`, and `visibility` (`public` / `private`).
- `content/changelog.json`: Website evolution log displayed on `/archive`.
- `content/media/`: Uploaded project images served safely via `/api/media?file=...`.

## Environment Variables

Copy `.env.example` to `.env.local` for local testing with `vercel dev`, and set the same variables in Vercel Project Settings before deploying:

| Variable | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Password required to sign into `/admin`. |
| `SESSION_SECRET` | Random secret (32+ chars) used to sign `HttpOnly` session cookies. |
| `GITHUB_TOKEN` | Fine-grained GitHub Personal Access Token with `Contents: Read and write` on this repo. |
| `GITHUB_OWNER` | GitHub username (`aswinsalishgit`). |
| `GITHUB_REPO` | Repository name (`PortfolioChannel`). |
| `GITHUB_BRANCH` | Target branch (`main`). |

## Local Development

1. Install Vercel CLI if not already installed (`npm i -g vercel`).
2. Create `.env.local` from `.env.example` and set `ADMIN_PASSWORD` and `SESSION_SECRET` (leave `GITHUB_TOKEN` unset to read/write local `content/` files during offline testing).
3. Start the local dev server:
   ```powershell
   vercel dev
   ```
4. Open `http://localhost:3000` for the public site and `http://localhost:3000/admin` for the admin interface.

## Deployment (Vercel)

1. Push the repository to GitHub (`main`).
2. Import `aswinsalishgit/PortfolioChannel` in the Vercel dashboard (Framework Preset: **Other**, no build command).
3. Add all six environment variables listed above in **Project Settings → Environment Variables**.
4. Deploy. Edits made in `/admin` commit directly to GitHub via `/api/admin/content` and `/api/admin/upload`, triggering automatic Vercel deployments.

## Admin Usage

- Visit `/admin` and sign in with `ADMIN_PASSWORD`.
- Use **Dashboard** for quick creation or to jump to drafts and published items.
- Use **Save draft** to store unfinished work privately (never exposed by `/api/public`) and **Publish** to make it live.
- Use **Preview** to inspect formatting before publishing.
- Use **Settings** to update your name, bio, `Currently exploring` items, contact email, and links.

## Security Notes

- Passwords are verified server-side using SHA-256 + `crypto.timingSafeEqual`.
- Login is rate-limited per IP (5 failed attempts per 15-minute window).
- Sessions use HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production) with 12-hour expiration.
- All write endpoints (`PUT /api/admin/content`, `POST /api/admin/upload`) require a valid session cookie and matching `X-CSRF-Token` header.
- Image uploads are capped at 2 MB, checked against binary magic bytes (PNG, JPEG, WebP, GIF), and stored with sanitized filenames.
- No secrets or tokens are stored in `public/` or `localStorage`.
