# Deploying MedAssist to Render

This guide shows how to deploy the medassist-monorepo (frontend + backend) to Render. It covers recommended service types, build/start commands for a monorepo, environment variable handling, Node version, and troubleshooting tips.

NOTE: This is an example guide. Adjust commands (package manager, build scripts) to match your repository and Render setup.

---

## Summary

- Frontend: Next.js 16 (React 19) — deploy as a Render Web Service (Node server).
- Backend: depends on framework — deploy as a Render Web Service (or Background Worker if long-running jobs).
- Monorepo: run build and start commands that `cd` into the workspace directories (frontend/ and backend/).

---

## Prerequisites

- A Render account (https://render.com)
- The repository connected to Render (Render can auto-deploy from GitHub)
- Ensure the repository's default branch is the branch you want Render to deploy (e.g., main)
- Knowledge of any environment variables your app needs (Firebase, SMTP, API keys, etc.)

---

## Recommended Node version

Next.js 16 and React 19 work best on Node 18+ (Node 18.x or Node 20.x). Configure the Node version in Render's dashboard for each service (or set an environment variable NODE_VERSION if you use render.yaml or cloud settings).

---

## Create a Frontend Web Service (Next.js)

1. In Render dashboard, click New -> Web Service.
2. Connect the GitHub repository `aleem02a/infosys_project`.
3. Fill in settings:
   - Name: medassist-frontend
   - Branch: main (or your chosen branch)
   - Region/Plan: (choose as needed)
   - Build Command:
     cd frontend && npm install && npm run build
   - Start Command:
     cd frontend && npm run start
   - Environment: Node
   - Node version: 18.x or 20.x (match your dev environment)
4. Add environment variables (see section below).
5. Create the service and allow Render to build/deploy.

Notes
- The frontend dev script uses port 6700 locally, but production on Render uses Render's PORT. Next's `next start` uses process.env.PORT automatically — no change required.
- If your frontend only needs to be a static export (no server-side rendering), you can use `next export` and deploy as a static site. But Next 16 often requires server support for app router/server components.

---

## Create a Backend Web Service

1. In Render dashboard, click New -> Web Service (or Background Worker for non-HTTP jobs).
2. Connect the same repository.
3. Settings example:
   - Name: medassist-backend
   - Build Command:
     cd backend && npm install && npm run build
   - Start Command:
     cd backend && npm run start
   - Environment variables and region/plan as needed.

Adjust the build/start commands to match the backend language/framework. If the backend uses Node and scripts are defined in backend/package.json, the above pattern should work.

---

## Environment variables and secrets

- Add environment variables in the Render dashboard per service (Frontend and Backend). Common variables:
  - NEXT_PUBLIC_* variables used by the frontend (publicly exposed to client-side code)
  - FIREBASE_SERVICE_ACCOUNT (or FIREBASE_PRIVATE_KEY / FIREBASE_CLIENT_EMAIL, etc.) for Firebase Admin
  - SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS for nodemailer
  - API keys and other secrets

Tips for service account JSON (Firebase admin)
- Option 1: Store the JSON as a single environment variable (e.g., FIREBASE_SERVICE_ACCOUNT) containing the full JSON string. In your backend, parse it: JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
- Option 2: Store individual keys as separate env vars (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY). If you store PRIVATE_KEY, ensure newlines are handled (replace \n with actual newlines or encode/decode as needed).

Security
- Do not commit any credentials to the repo. Use Render's dashboard to store secrets.

---

## Example render.yaml (optional)

You can use render.yaml to define services as code. Adjust paths, service names, and environment variables as needed. This example demonstrates two web services that run build/start commands from a monorepo.

# Example (render.yaml) — SAMPLE ONLY

services:
  - type: web
    name: medassist-frontend
    env: node
    branch: main
    buildCommand: cd frontend && npm install && npm run build
    startCommand: cd frontend && npm run start
    plan: free

  - type: web
    name: medassist-backend
    env: node
    branch: main
    buildCommand: cd backend && npm install && npm run build
    startCommand: cd backend && npm run start
    plan: free

Notes about render.yaml:
- Render's YAML schema may evolve; use the Render docs to validate exact keys and format before applying.

---

## Health checks and readiness

- For frontend: ensure your app responds on the root path or a health endpoint. Render will automatically send requests to the start command's assigned port.
- For backend: add a lightweight `/health` or `/status` endpoint that returns 200 to easily verify the service is running.

---

## Common problems & troubleshooting

Build fails due to dependency errors
- Ensure the build command runs `npm install` inside the workspace directory (cd frontend && npm install). If your project relies on root-level workspaces, you might instead need to run `npm install` in the repo root then build each workspace. Example:
  - Build Command: npm install && npm run build -w frontend

Missing environment variables
- Confirm that all required env vars are present in Render's dashboard for each service.
- Remember: NEXT_PUBLIC_* vars must be set for client-side code.

Firebase credentials errors
- If Firebase Admin fails to initialize, check the shape of the service account JSON you provided and how you parse it in your code.

Port binding issues
- Do not hardcode a port in production. Next's `next start` will bind to process.env.PORT; custom servers must respect process.env.PORT.

Build succeeds locally but fails on Render
- Check Node version mismatch. Set same Node version in Render as your local environment.
- Check for optional environment variables required during build (e.g., API keys referenced during build-time).

---

## Optional: Deploy using Docker

If you prefer Docker, create a Dockerfile for each service and configure Render to use Docker for builds. This gives more reproducible builds and control over Node version and system dependencies.

---

## After deployment

- Verify frontend is accessible at the Render URL (or your custom domain if configured).
- Test key flows: authentication, database access, API calls to backend, email sending, file uploads.

---

## Need help?

If you'd like, I can:
- Create a ready-to-use render.yaml adapted to this repo and commit it (you'll need to confirm where to store secrets).
- Inspect frontend and backend code to produce specific Render build/start commands and a minimal health endpoint.

Tell me which of the above you'd like me to do next (generate render.yaml, inspect frontend, inspect backend, or both).