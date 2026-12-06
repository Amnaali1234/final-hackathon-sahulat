# SAHULAT Architecture

```text
React + Vite Client
  - React Router and protected role routes
  - Axios REST client
  - JWT session state
  - Socket.IO client
          |
          v
Express API + Socket.IO
  - JWT and role middleware
  - Validation and ownership checks
  - Multer document uploads
          |
          +--> MongoDB through Mongoose
          |      users, categories, provider profiles,
          |      services, bookings and embedded histories,
          |      availability, reviews and rating aggregates,
          |      wallets, payments, notifications
          |
          +--> Private provider uploads
```
