# SAHULAT API

Base URL: `http://localhost:5000/api`

Protected requests use `Authorization: Bearer <JWT>`. Admin registration is not available through public signup; configure a private `ADMIN_INVITE_CODE` and call `POST /auth/register-admin`.

## Authentication and profile

- `POST /auth/register` — customer or provider signup
- `POST /auth/register-admin` — admin signup with invite code
- `POST /auth/login` — supports optional `rememberMe`
- `GET /auth/me`
- `POST /auth/logout`
- `PUT /users/profile` — update the authenticated user profile

## Categories, services, and providers

- `GET /categories` — active categories
- `GET /services?search=&category=&minPrice=&maxPrice=&sort=&page=&limit=` — active services; case-insensitive partial search across service names, categories, descriptions, and keywords; sort values: `name`, `price-low`, `price-high`, `rating`; response includes `pagination`
- `GET /services/:id`
- `GET /providers?area=` — approved public provider fields, optionally filtered by service area
- `GET /providers/:id` — approved public provider profile; excludes contact details and verification documents
- `POST /providers/apply` — provider multipart application with up to five documents
- `GET /providers/me`
- `GET /providers/availability?from=YYYY-MM-DD&to=YYYY-MM-DD` — approved provider schedule (maximum 90 days)
- `PUT /providers/availability` — save one date and an array of non-overlapping `{ "start": "09:00", "end": "12:00" }` slots; an empty array clears that date
- `PATCH /providers/availability/status` — set `{ "available": true|false }`

## Bookings and reviews

- `POST /bookings` — customer creates a booking using an active service
- `GET /bookings` — role-scoped bookings
- `GET /bookings/:id`
- `GET /bookings/:id/history`
- `GET /bookings/track/:trackingNumber` — public status lookup
- `PATCH /bookings/:id/status` — provider/admin status update
- `PATCH /bookings/:id/cancel` — customer cancels their own eligible booking
- `POST /reviews` — customer reviews an assigned completed booking once; rating is 1–5
- `GET /reviews/booking/:bookingId` — own review for a booking
- `GET /reviews/mine` — customer or provider review history
- `GET /reviews/provider/:providerId?page=&limit=` — approved provider reviews
- `GET /reviews/admin?status=&page=&limit=` — admin moderation queue
- `PATCH /reviews/admin/:id` — admin sets status to `approved` or `rejected`

Allowed booking transitions are `Requested` → `Accepted` → `On the way` → `In Progress` → `Completed`. `Requested` and `Accepted` bookings may be cancelled by the customer. Provider acceptance requires approval, availability, matching service category, and service-area coverage.

## Wallet and notifications

- `GET /wallet` — wallet balance and recent transactions
- `POST /wallet/add-funds` — simulated customer top-up
- `GET /wallet/transactions`
- `GET /wallet/transactions/:id` — customer-owned receipt
- `POST /wallet/pay/:bookingId` — pay for a completed booking; send an `Idempotency-Key` header
- `GET /notifications`
- `PATCH /notifications/:id/read`
- `PATCH /notifications/read-all`

Payments are simulated. No real payment gateway or bank integration is configured.
For databases created with the earlier payment schema, run `npm run migrate:payment-index` before using payment retries; it safely verifies active-payment duplicates before updating the index.

## Admin

- `GET /admin/analytics?from=&to=` — totals and date-filtered booking, category, area, recent activity, and simulated revenue reports
- `GET /admin/users?search=&role=&page=&limit=`
- `PATCH /admin/users/:id` — set `{ "active": true|false }`
- `GET /admin/providers`
- `GET /admin/providers/:id/documents/:documentId` — private provider document
- `PATCH /admin/providers/:id/verification` — approve/reject application
- `PATCH /admin/providers/:id/status` — activate/deactivate provider account
- `GET /admin/bookings?status=&search=&from=&to=&page=&limit=`
- `GET /admin/services`
- `POST /admin/services`
- `PATCH /admin/services/:id`
- `DELETE /admin/services/:id` — deactivate service

## Realtime events

Authenticated Socket.IO clients join their user and role rooms. Persisted notifications are emitted as `notification:new`; booking updates emit `booking:new` and `booking:status`.
