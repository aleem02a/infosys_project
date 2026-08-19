# MedAssist (medassist-monorepo)

MedAssist is a medical-assistant web platform implemented as a monorepo (Next.js frontend + backend services).

Live demo (Deployed on Render): https://medassist-ai-platform.onrender.com/features

## Overview

This repository uses a workspace setup with two main workspaces:
- frontend — Next.js (React) application
- backend — server-side services/logic

The root package.json defines workspace scripts to run and build each workspace.

## Monorepo structure

- frontend/ — Next.js frontend (React 19, Next 16)
- backend/ — server-side code (APIs, integrations)

## Getting Started

Requirements
- Node.js (use a version compatible with Next.js 16)
- npm / yarn / pnpm

Run locally (from repo root)

- Start frontend dev server:
  - npm run dev:frontend
  - (or) npm run dev -w frontend
  - The frontend dev server listens on port 6700 by default (see frontend/package.json).

- Start backend dev server:
  - npm run dev:backend
  - (or) npm run dev -w backend

Build
- npm run build:frontend
- npm run build:backend

## Deployment notes (Render)

This project is deployed on Render. If you want to deploy to Render (or troubleshoot), keep these items in mind:

- Build & Start commands (example per service):
  - Frontend build: cd frontend && npm install && npm run build
  - Frontend start: cd frontend && npm run start
  - Backend build/start: adjust per backend framework (see backend package.json)

- Render provides a PORT environment variable. Ensure production start commands use the PORT Render assigns (Next's start command uses process.env.PORT automatically).

- Environment variables commonly required (examples):
  - Firebase credentials (if using Firebase Admin / SDK)
  - NEXT_PUBLIC_* variables consumed by frontend
  - SMTP credentials for nodemailer (if used)
  - Any other API keys or secrets used by backend services

- Node version: ensure the Render service uses a Node version compatible with Next.js 16 and React 19.

## Notes & Recommendations

- The current README was previously the default create-next-app template. This file now includes the live deployment link and quick run/deploy instructions.
- For production on Render, verify that all required environment variables are set in the Render dashboard and that the correct build/start commands are used for each service.

## Contributing

Contributions are welcome. Please open issues or PRs with a clear description of the change.

## License

TBD

## Contact

Repository: https://github.com/aleem02a/infosys_project

Live demo: https://medassist-ai-platform.onrender.com/features
