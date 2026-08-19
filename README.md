# MedAssist (medassist-monorepo)

MedAssist is a medical-assistant web platform implemented as a workspace-based monorepo that combines a modern Next.js frontend (React 19, Next 16) with dedicated backend services. It’s designed as a developer-ready starter for building AI-assisted healthcare applications: the repository separates user-facing UI and server-side logic into workspaces, provides workspace scripts to run and build each service, and includes guidance for deploying a cohesive production stack (example deploy target: Render).

This repository contains:
- frontend/ — Next.js application that serves the user-facing medical assistant UI and client-side features. The frontend uses React 19 and Next 16 and supports environment-driven configuration for public-facing variables.
- backend/ — server-side services and API logic for integrations, authentication, data handling, and other backend-only functionality. Structure and start scripts are kept separate so backend services can be developed and deployed independently.

Why it exists:
MedAssist aims to accelerate the development of healthcare-facing web tooling by providing a focused monorepo scaffold that demonstrates a clear separation between frontend and backend concerns while remaining easy to run locally and deploy. It’s a practical base for teams building AI-enabled features, cloud integrations (Firebase, SMTP, external APIs), or production-ready Next.js apps.

Key developer notes:
- Workspace scripts at the repo root simplify running and building each service (examples: npm run dev:frontend, npm run dev:backend, npm run build:frontend, npm run build:backend).
- Requirements: Node.js compatible with Next.js 16 and your preferred package manager (npm/yarn/pnpm).
- Deployment (Render): ensure the service uses a Node version compatible with Next.js 16 and that required environment variables (e.g., Firebase credentials, NEXT_PUBLIC_* variables, SMTP/API keys, and Render’s PORT) are configured.

Who should use it:
- Developers building healthcare-facing web applications who want a monorepo scaffolding with a Next.js frontend and separate backend services.
- Teams looking for an easy-to-deploy reference implementation for integrating authentication, email, cloud SDKs, and an extensible medical assistant UI.

Next steps & contribution ideas:
- Add a LICENSE and expand the README with API docs, environment variable specifications, and contribution guidelines.
- Clarify backend service frameworks and add example environment variable files (.env.example) for each workspace.
- Add tests, CI, and more deployment templates (Render, Vercel, Docker) if desired.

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
