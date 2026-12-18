# MORAIS Architecture & Construction — Full-Stack Website & Admin CMS

Complete full-stack application for **MORAIS Architecture & Construction**:
- **Frontend** (root folder): React + Vite + Tailwind CSS + GSAP + Three.js + Admin CMS (`/admin`)
- **Backend** (`server/` folder): Node.js + Express.js + MongoDB Atlas (Mongoose) + Cloudinary + JWT Auth

---

## Folder Structure

```text
oriel/
├── src/                  # React frontend + /admin CMS dashboard
├── public/               # Static assets
├── server/               # Express.js backend API
│   ├── src/
│   │   ├── config/       # Env, MongoDB, Cloudinary setup
│   │   ├── models/       # Mongoose schemas
│   │   ├── controllers/  # API business logic
│   │   ├── routes/       # Public, Auth, and Admin routes
│   │   ├── middleware/   # JWT auth, upload, validation, errors
│   │   ├── services/     # Media upload/delete & activity logs
│   │   └── scripts/      # Idempotent database seed script
│   └── .env.example
├── .env.example          # Frontend env example
└── README.md
```

---

## Step-by-Step Setup & How to Run

### 1. Install Dependencies

Open PowerShell in the project root (`d:\Downloads\Morais\oriel`) and run:

```powershell
# Install frontend packages
npm install

# Install backend packages
cd server
npm install
cd ..
```

---

### 2. Configure Environment Variables (`server/.env`)

Create `server/.env` by copying `server/.env.example`:

```powershell
Copy-Item server\.env.example server\.env
```

Open `server/.env` and fill in your values:

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173

# 1) MongoDB Atlas connection string
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/morais_cms?retryWrites=true&w=majority

# 2) Long random secret for JWT login cookies (32+ characters)
JWT_SECRET=your_super_long_random_secret_key_here_123456
JWT_EXPIRES_IN=7d
COOKIE_NAME=morais_admin_token

# 3) Cloudinary credentials (from Cloudinary Dashboard)
# Note: If left as default, uploads automatically fall back to local server/uploads/ folder
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_FOLDER=morais

# 4) Your initial Admin login credentials (used when seeding)
ADMIN_NAME=MORAIS Administrator
ADMIN_EMAIL=admin@moraisconstructions.in
ADMIN_PASSWORD=ChangeMeStrongPassword123!
```

> **MongoDB Atlas tip**: Make sure your current IP address (or `0.0.0.0/0` for development) is allowed under **Network Access** in MongoDB Atlas.

---

### 3. Seed & Migrate Existing Data into MongoDB

Run this **once** to create your Admin user and migrate all 8 projects, galleries, 5 catalogues, 4 services, about content, and site settings into MongoDB (and Cloudinary if configured):

```powershell
cd server
npm run seed
cd ..
```

*(Safe to run again — it will not create duplicate records.)*

---

### 4. Run Backend and Frontend (Two Terminals)

You need **two** terminal windows open at the same time:

**Terminal 1 — Start the Backend API (`http://localhost:5000`):**
```powershell
cd server
npm run dev
```
You should see:
`MongoDB connected: ...`
`MORAIS CMS API listening on http://localhost:5000 (development)`

**Terminal 2 — Start the Frontend (`http://localhost:5173`):**
```powershell
npm run dev
```
Vite automatically proxies `/api` and `/uploads` requests to `http://localhost:5000`.

---

### 5. Open the Website & Admin Panel

- **Public Website**: [http://localhost:5173](http://localhost:5173)
- **Admin CMS Login**: [http://localhost:5173/admin](http://localhost:5173/admin)
  - Sign in using the `ADMIN_EMAIL` and `ADMIN_PASSWORD` you set in `server/.env`.

---

## Production Build

To build the frontend for production:
```powershell
npm run build
```

If you host the frontend and backend on **different** domains in production:
1. Create `.env` in the root folder (from `.env.example`) and set `VITE_API_URL=https://your-backend-domain.com`.
2. In `server/.env`, set `NODE_ENV=production` and `CLIENT_URL=https://your-frontend-domain.com`.

---

## Quick Troubleshooting

- **Website shows "Unable to load projects" or blank data**: Make sure Terminal 1 (`cd server; npm run dev`) is running and you ran `npm run seed`.
- **Login fails on `/admin`**: Check that `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env` match what you typed, and that `npm run seed` finished without errors.
- **Images not uploading to Cloudinary**: Verify `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `server/.env`. Without them, uploads save locally to `server/uploads/`.
