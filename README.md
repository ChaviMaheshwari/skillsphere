# SkillSphere

SkillSphere is a freelance marketplace for clients and freelancers. It provides role-oriented dashboards for posting and finding work, proposals, project contracts and milestones, messaging, and administrative management.

## Features

- **Client and freelancer workflows:** profiles, job listings, freelancer discovery, proposals, contracts, submissions, and project progress.
- **AI-assisted job and proposal tools:** Gemini-backed assistance and matching utilities are present in the server; some matching functionality also has a local implementation.
- **Realtime collaboration:** Socket.IO supports chat events and call signaling, including WebRTC voice/video signaling.
- **Payments and escrow records:** Razorpay-oriented UI and API routes, MongoDB payment records, and escrow status handling. This is not a complete payment gateway integration; see [Known limitations](#known-limitations).
- **Admin dashboard:** user administration, verifications, job approvals, payment and withdrawal records, fraud alerts, analytics, reviews, disputes, reports, notifications, and platform settings.
- **Authentication:** email/password and Google sign-in flows, JWT-protected APIs, and role-based admin authorization.

## Technology

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS, Recharts, and Socket.IO client.
- **Backend:** Node.js, TypeScript, Express 4, and Socket.IO.
- **Database:** MongoDB accessed through Mongoose schemas and models. MongoDB is required to start the backend.
- **Other integrations/configuration:** Google OAuth verification and Gemini AI are implemented. Razorpay settings and verification-related code exist, but actual gateway settlement is not integrated. Cloudinary variables are present in the server environment template; this README does not claim an active upload integration.

## Architecture

```text
skillsphere/
├── client/
│   ├── public/                 # Static frontend assets
│   └── src/
│       ├── assets/             # Images and other assets
│       ├── components/         # Shared UI, chat, payments, and progress components
│       ├── context/            # Auth, socket, and theme contexts
│       ├── hooks/              # Client hooks
│       ├── pages/              # App pages and role/admin dashboards
│       ├── services/           # HTTP API client
│       ├── types/              # Frontend TypeScript types
│       └── utils/              # Client utilities
├── server/
│   ├── data/                   # Local-only migration source directory; not committed
│   └── src/
│       ├── config/             # Environment and MongoDB connection
│       ├── controllers/        # API handlers
│       ├── middleware/         # Authentication and error handling
│       ├── models/Schemas.ts   # Mongoose schemas and models
│       ├── routes/             # Express API route registration
│       ├── scripts/            # JSON-to-MongoDB migration
│       ├── services/           # AI and other service helpers
│       ├── sockets/            # Socket.IO chat/call signaling
│       ├── types/              # Backend TypeScript types
│       ├── utils/              # Admin seeding helpers
│       ├── app.ts              # Express app and API mounts
│       └── server.ts           # MongoDB connection and HTTP/socket startup
├── .env.example                # Combined variable reference
├── client/.env.example         # Frontend variables
└── server/.env.example         # Backend variables
```

The client communicates with the Express API under `/api`. The backend connects to MongoDB before it starts listening and hosts Socket.IO on the same HTTP server. The Vite development server runs on port `3000` and proxies `/api` and `/socket.io` to `http://localhost:5000`.

## Requirements

- Node.js and npm
- A reachable MongoDB instance and its connection URI

## Environment setup

Copy the templates to local environment files and replace placeholders with your own values:

```text
client/.env.example  -> client/.env
server/.env.example  -> server/.env
```

The root `.env.example` lists both groups together. It can be copied to a root `.env` for server-side values; the server config checks the current directory and its parent for `.env`. Never commit actual `.env` files or put server secrets in a `VITE_` variable.

### Client variables (`client/.env`)

| Variable | Purpose |
|---|---|
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth web client ID used by the sign-in page |
| `VITE_API_URL` | Listed in the template as the API base URL, but the current API client hardcodes `http://localhost:5000/api`; changing this variable alone does not configure API requests |
| `VITE_SOCKET_URL` | Socket.IO server URL; defaults in the client to localhost during local development or the current origin otherwise |

### Server variables (`server/.env` or root `.env`)

| Variable | Purpose |
|---|---|
| `PORT` | HTTP server port; defaults to `5000` |
| `NODE_ENV` | Selects development middleware or production static-file serving behavior |
| `JWT_SECRET` | JWT signing and verification secret; set a unique, strong value |
| `MONGODB_URI` | Required MongoDB connection URI |
| `GOOGLE_CLIENT_ID` | Server-side Google credential audience for token verification |
| `GEMINI_API_KEY` | Gemini API key for AI-backed helpers |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay-related configuration used by the payment code; does not by itself provide complete payment/refund/payout processing |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Present in the template and config; an active Cloudinary upload flow is not documented here |

The Mongoose connection selects the database name `skillsphere_submission`. MongoDB connection failure aborts backend startup. Set up a MongoDB user/network access and a URI appropriate for your own MongoDB deployment.

## Install and run locally

From the repository root:

```bash
npm install
```

Set the environment variables and ensure MongoDB is available before starting the backend. Run the frontend and backend in separate terminals:

```bash
# Terminal 1: Vite frontend (http://localhost:3000)
npm run dev

# Terminal 2: Express API and Socket.IO (http://localhost:5000)
npm run dev:server
```

The root `dev` script starts only the client. Equivalent directory-local commands are `npm run dev` from `client/` and `npm run dev` from `server/`.

## JSON-to-MongoDB migration

`server/data/database.json` is intentionally excluded from the public GitHub repository because it contains local application data. A fresh installation does not need this file to run SkillSphere with MongoDB.

Existing users who want to migrate legacy JSON data must provide their own compatible backup at `server/data/database.json`. The migration script reads this file and imports its records into the existing Mongoose collections. It validates records against the schemas, uses insert-only upserts keyed by the project’s custom IDs (or user email), and reports inserted/skipped counts. It does not modify or delete the original JSON file; keep your own backup safe.

1. Back up the MongoDB target and place your compatible legacy JSON backup at `server/data/database.json`.
2. Configure `MONGODB_URI` and ensure the database is reachable.
3. From the `server/` directory, run:

   ```bash
   npx tsx src/scripts/migrateJsonToMongo.ts
   ```

4. Review the migration summary and verify representative records before using the application.

Rerunning the migration skips documents that already exist; it does not refresh existing MongoDB records from later edits to the JSON file. Optional collections are imported only when present in the source.

## API, authentication, and errors

API routes are mounted under `/api`:

- `/auth` — registration, login, Google sign-in, user profile and account operations
- `/jobs`, `/proposals`, `/contracts`, `/submissions`, `/milestones` — marketplace and project workflows
- `/chat`, `/notifications` — messaging and notifications
- `/payments` — order/escrow-related endpoints
- `/admin` — administrator endpoints
- `/health` — backend health response

Most protected endpoints require a bearer JWT. Admin routes apply both authentication and the `admin` role check. Public registration rejects the `admin` role; the server also includes an admin seeding helper, so review and change its seeded credentials before deploying.

Controllers perform request checks for relevant inputs, and Mongoose schema validators enforce configured enums and required fields on validated writes. The Express app has centralized error middleware; many controllers also handle database errors locally and return JSON error responses. This is not a claim that every route uses a single comprehensive request-validation framework.

## Build, type-check, and start

Available root scripts:

```bash
npm run build             # Build client, then bundle server
npm run build:client      # Build client only
npm run build:server      # Build server only
npm run lint              # Client and server TypeScript checks
npm start                 # Start the backend production script
```

Directory-local scripts:

```bash
# client/
npm run build
npm run preview
npm run lint

# server/
npm run build
npm run start
npm run lint
```

Targeted server type-check:

```bash
npx tsc --noEmit --project server/tsconfig.json
```

The manifests define build and TypeScript-check scripts but no automated test script or test files. Run the checks above for verification; this README does not assert that a check has passed.

The backend production script runs `server/dist/server.cjs`. In production mode, the server also attempts to serve a `dist/index.html` relative to its working directory. The client build writes to `client/dist`, while the server build writes to `server/dist`; arrange the frontend assets at the path expected by the deployed backend, or host the frontend separately and configure its API/socket endpoints. No deployment manifests, hosting provider configuration, or deployed URL are included in this repository.

## Known limitations

- **Refunds and withdrawals:** The admin API currently has no payment-gateway refund or payout operation. Its refund and withdrawal handlers report that processing is unavailable and leave the payment `Escrow Held` and the withdrawal `Pending`. They do not mark either as settled.
- **Disputes and settlement:** Admin dispute decisions update the dispute record only. Financial settlement is separate and remains pending; choosing a dispute outcome does not issue a refund, release escrow, or credit earnings.
- **Payment gateway:** The project contains Razorpay-oriented UI and endpoints, but no complete integration for confirmed gateway charges, refunds, or payouts. A database payment record or an order-shaped response should not be treated as proof that funds moved.
- **Frontend API configuration:** `VITE_API_URL` appears in the template, but `client/src/services/api.ts` currently uses a hardcoded localhost API URL. Configure or update this before deploying the client away from local development.
- **Deployment layout:** Build outputs and the backend’s production static-file lookup require deployment packaging/configuration; no CI workflow or hosting-specific deployment setup is present.

## Code0 development experience

During this project, Code0 was used to:

1. Inspect the admin controller and Mongoose schemas to map legacy admin operations to the existing models.
2. Migrate the admin controller from the in-memory JSON store to asynchronous MongoDB queries and updates.
3. Review admin response shapes and sensitive user/verification data handling against the frontend and schemas.
4. Correct admin refund, withdrawal, and dispute handlers so they do not represent unexecuted gateway settlement as completed, and validate report types.
5. Inspect the actual package scripts, environment templates, routes, models, and migration implementation while preparing this documentation.

## Future improvements

- Integrate and test gateway-backed payment capture, refunds, and payouts with verified provider responses and idempotent settlement records.
- Configure the client API URL for non-local environments and define a consistent production asset/deployment layout.
- Add automated tests for authentication and authorization, migration behavior, admin operations, and payment-state transitions.
- Replace development/default credentials and ensure production secrets are supplied securely.
