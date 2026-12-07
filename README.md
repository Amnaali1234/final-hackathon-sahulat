# SAHULAT

SAHULAT is a premium, responsive MERN services marketplace for everyday Pakistani services. It includes customer, provider, and admin role flows, verified providers, bookings, status history, notifications, and a simulated wallet.

> Wallet funds are simulated. There is no real payment gateway or bank transfer.

## Project structure

```text
Final-Hackathon/
├── frontend/          React + Vite client
├── backend/           Express, Socket.IO and MongoDB API
├── docs/              API and architecture documentation
├── README.md
└── .gitignore
```

## Setup

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm run seed
npm run seed:services
npm run dev
```

Use MongoDB locally or set `MONGO_URI` to your MongoDB deployment. Set a strong `JWT_SECRET` and private `ADMIN_INVITE_CODE`.

When upgrading an existing database from the older payment schema, run `npm run migrate:payment-index` before starting the API. The migration checks for duplicate active payments before changing the unique booking index; it does not delete payment records.

## Commands

| Location | Command | Purpose |
|---|---|---|
| frontend | `npm run dev` | Start Vite at http://localhost:5173 |
| frontend | `npm run build` | Build the client |
| backend | `npm run dev` | Start API and Socket.IO |
| backend | `npm start` | Start API without Nodemon |
| backend | `npm run seed` | Idempotently add synthetic demo records without deleting existing data |
| backend | `npm run seed:services` | Idempotently add the service catalog and active categories |
| backend | `npm test` | Run focused API and business-rule tests |

## Seed accounts

| Role | Email | Password |
|---|---|---|
| Customer | customer@sahulat.demo | SahulatDemo123! |
| Provider | provider@sahulat.demo | SahulatDemo123! |
| Pending provider | pending-provider@sahulat.demo | SahulatDemo123! |
| Admin | admin@sahulat.demo | SahulatDemo123! |

These are synthetic demo credentials for a fresh database. Seeding preserves existing users and does not reset their passwords. Never reuse real passwords. The admin demo is seeded directly for local demonstration; public admin registration still requires the private invite-code endpoint.

## Security

- bcrypt password hashing and JWT bearer authentication
- Server-side role authorization and booking ownership checks
- Helmet, CORS allowlisting, auth rate limiting and request limits
- Multer PDF/JPG/PNG validation with a 5 MB limit
- Private provider documents exposed only to authenticated admins
- Unique tracking numbers and unique payment idempotency keys
- Atomic wallet decrement and immutable booking history
- JWT-authenticated Socket.IO rooms
- Completed-booking reviews with rating aggregation and admin moderation
- Provider availability schedules and paginated service/admin search

## Workflow

1. Register or sign in.
2. Customer creates a booking from the service marketplace.
3. Provider accepts and progresses assigned jobs.
4. Customer tracks status and pays from the simulated wallet.
5. Admin verifies providers and views MongoDB aggregation analytics.

The API requires MongoDB before it starts. Full database-backed workflows cannot be exercised until `MONGO_URI` points to a running MongoDB instance.

## Documentation

- [API documentation](docs/API.md)
- [Architecture](docs/architecture.md)
- [Postman collection](docs/sahulat.postman_collection.json)

## AI tool declaration

This implementation was created with assistance from Copilot AI tooling. Review all deployment credentials and security settings before public use.
