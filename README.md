# Street Runway Marketplace

This repository contains two independent applications:

- `frontend/` — the existing React, Vite, and TypeScript marketplace frontend.
- `backend/` — the Laravel REST API with Sanctum authentication and vendor-application approval endpoints.

The frontend source and project files were moved without redesigning or rewriting them. Its original documentation and Lovable project configuration remain in `frontend/`.

## Run the frontend

```sh
cd frontend
npm install
npm run dev
```

Production build:

```sh
cd frontend
npm run build
```

## Run the backend

After Laravel is installed and its dependencies are available:

```sh
cd backend
php artisan serve
```

The API origin is set with `VITE_API_URL` in `frontend/.env` (ignored by Git). `frontend/.env.example` contains the Modora API origin template; the client appends `/api/v1`. Copy it to `.env` if you need to recreate the local frontend configuration. Login credentials are managed by the API and are not stored in this repository.

## Git

The single Git repository remains at this project root. Root `.gitignore` covers dependency folders, generated output, caches, logs, and environment secrets for both applications.
