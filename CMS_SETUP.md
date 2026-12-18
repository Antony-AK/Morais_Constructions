# MORAIS Architecture & Construction — Full-Stack CMS Setup Guide

## Architecture Overview

- **Frontend**: Existing React + Vite + Tailwind CSS + GSAP + Three.js application (`src/`), with a dedicated Admin CMS at `/admin`.
- **Backend**: Node.js + Express.js REST API (`server/src/`) using Mongoose for MongoDB Atlas, JWT in HTTP-only cookies, Helmet, CORS, rate limiting, and `express-validator`.
- **Media Storage**: Cloudinary (`server/src/services/mediaService.js`) with automatic local fallback (`server/uploads/`) when Cloudinary credentials are not yet configured.

---

## 1. Prerequisites

- Node.js 18+ (tested on v20.19.0)
- A **MongoDB Atlas** cluster (or local MongoDB instance)
- A **Cloudinary** account (for persistent image and PDF hosting in production)

---

## 2. Backend Setup

1. Install backend dependencies:
   ```bash
   cd server
   npm install
   ```

2. Create `server/.env` from `server/.env.example`:
   ```bash
   cp .env.example .env
   ```

3. Configure `server/.env`:
   - `MONGODB_URI`: Your MongoDB Atlas connection string.
   - `JWT_SECRET`: A long random secret string (32+ characters).
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: From your Cloudinary Dashboard.
   - `ADMIN_EMAIL` & `ADMIN_PASSWORD`: Initial super-admin credentials used by the seed script.

---

## 3. Seed & Migrate Existing Data

Run the idempotent seed script from `server/`:

```bash
cd server
npm run seed
```

What this migrates & seeds:
- Initial Admin user (from `ADMIN_EMAIL` / `ADMIN_PASSWORD`)
- All 8 client projects and their ordered gallery images from `src/assests/porjects/`
- Project categories (`Architecture`, `Construction`, `Residential`, `Interiors`)
- All 5 catalogues, preview spreads, and catalogue categories
- All 4 services (`Painting`, `Plumbing`, `Remodeling`, `Demolishing`)
- About page content (story, values, disciplines, milestones)
- Website settings (contact details, hero content, statement, footer)

Running `npm run seed` multiple times will **not** create duplicate records.

---

## 4. Start the Application

### Development
1. Start the backend API (`http://localhost:5000`):
   ```bash
   cd server
   npm run dev
   ```
2. Start the frontend Vite server (`http://localhost:5173`):
   ```bash
   npm run dev
   ```
   Vite proxies `/api` and `/uploads` requests to `http://localhost:5000` automatically.

### Production Build
```bash
npm run build
```
If deploying frontend and backend on separate domains, set `VITE_API_URL` in the root `.env` (see `.env.example`) and `CLIENT_URL` in `server/.env`.

---

## 5. Admin Panel Access

- Navigate to `/admin` (or `/admin/login`).
- Sign in using the `ADMIN_EMAIL` and `ADMIN_PASSWORD` configured in `server/.env`.
- There is intentionally **no** public admin registration page.

---

## 6. REST API Endpoints

### Public (`GET` published content only, `POST` enquiries)
- `GET /api/health`
- `GET /api/public/projects`
- `GET /api/public/projects/:slug`
- `GET /api/public/catalogues`
- `GET /api/public/services`
- `GET /api/public/about`
- `GET /api/public/settings`
- `POST /api/public/enquiries`

### Authentication
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `PUT /api/auth/profile`

### Protected Admin (`/api/admin/*`)
- `GET /api/admin/dashboard`
- `GET|POST|PUT|DELETE /api/admin/projects`
- `GET|POST|PUT|DELETE /api/admin/project-categories`
- `GET|POST|PUT|DELETE /api/admin/catalogues`
- `GET|POST|PUT|DELETE /api/admin/catalogue-categories`
- `GET|POST|PUT|DELETE /api/admin/services`
- `GET|PUT /api/admin/about`
- `GET|PUT /api/admin/settings`
- `GET|PUT|DELETE /api/admin/enquiries`
- `GET /api/admin/activity`
- `POST /api/admin/uploads/image` | `images` | `pdf`
