# Form & Field — E-commerce Cart & Checkout

A full-stack guest shopping application with a considered, responsive storefront, persistent cart, validated checkout, server-priced orders, and MongoDB inventory management. Payment processing is intentionally out of scope; orders use Pay on Delivery.

## Features

- Product catalog with search, category filtering, price sorting, and product details.
- Stock-aware cart with quantity controls, item removal, localStorage persistence, and integer paise calculations.
- Indian checkout validation for email, mobile number, and PIN code.
- API-side product repricing and conditional inventory decrements in a MongoDB transaction.
- Persistent order snapshots and order summaries loaded from the API by order ID.
- Responsive layouts, loading/empty/error states, print order action, security headers, CORS configuration, and order rate limiting.

## Stack and architecture

- `frontend/`: React 18, Vite, TypeScript, Tailwind CSS, React Router, Axios, React Hook Form, Zod, Lucide, Sonner.
- `backend/`: Express, TypeScript, MongoDB/Mongoose, Zod, Helmet, CORS, express-rate-limit.
- Frontend API services use a centralized Axios instance in `frontend/src/App.tsx`; backend routes, schemas, and controllers are kept in `backend/src/app.ts` with models separated in `backend/src/models`.

```text
frontend/src/App.tsx           UI, routes, cart context, API integration
frontend/src/index.css         responsive storefront styling
backend/src/app.ts             REST endpoints and request validation
backend/src/models             Product and order schemas
backend/src/scripts/seed.ts    12 sample catalog products
```

## Prerequisites

Node.js 20+, npm, and MongoDB Atlas or a local MongoDB replica set. Order creation uses a transaction; standalone MongoDB servers do not support it.

## Local setup

1. In `backend/`, copy `.env.example` to `.env`, then set `MONGODB_URI`, `PORT=4000`, and `FRONTEND_ORIGIN=http://localhost:5173`.
2. In `frontend/`, copy `.env.example` to `.env` and set `VITE_API_URL=http://localhost:4000/api`.
3. Install and seed:

```sh
cd backend && npm install && npm run seed
```

4. In another terminal, start API and UI:

```sh
cd backend && npm run dev
cd frontend && npm install && npm run dev
```

5. Visit http://localhost:5173. Health status: http://localhost:4000/api/health.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string; keep secret |
| `PORT` | API port (Render supplies this in production) |
| `FRONTEND_ORIGIN` | Comma-separated allowed storefront origins |
| `VITE_API_URL` | Public API base URL including `/api` |

## API

All successful responses use `{ "success": true, "data": ... }`; errors use `{ "success": false, "error": "..." }`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | API and database status |
| GET | `/api/products?search=&category=&sort=price-asc` | Active products, searchable/filterable/sortable |
| GET | `/api/products/:id` | Product details |
| GET | `/api/categories` | Active product categories |
| POST | `/api/orders` | Validate, reprice, reserve stock, create order; requires a UUID `Idempotency-Key` header |
| GET | `/api/orders/:id` | Retrieve saved order snapshot |

Order request shape (send a fresh UUID in `Idempotency-Key` for each checkout attempt; reuse it for network retries of that attempt):

```json
{
  "customer": {"name":"Asha Rao","email":"asha@example.com","phone":"9876543210"},
  "shippingAddress": {"address":"12 Park Street","city":"Pune","state":"Maharashtra","pincode":"411001"},
  "items": [{"productId":"<24-character MongoDB id>","quantity":2}]
}
```

Submitted prices/totals are not accepted. Product prices and stock are read and checked by the backend.

## Sample shopping flow

Open the storefront, browse or search products, view an item, add products, adjust quantities/remove an item in the bag, verify the total, and proceed to checkout. Submit a valid customer and delivery address; then verify the order confirmation and open the saved order summary by its ID.

## Build and deployment

```sh
cd backend && npm install && npm run build
cd frontend && npm install && npm run build
```

Deploy `backend/` as a Render web service (configuration in `backend/render.yaml`), set `MONGODB_URI` and production `FRONTEND_ORIGIN`, and run `npm run seed` once against the target database. Deploy `frontend/` to Vercel with `VITE_API_URL` set to the Render API URL plus `/api`; `frontend/vercel.json` handles SPA routes. Set Atlas network access to allow the Render service. The transaction-based checkout requires Atlas or another replica-set deployment.

Live application URL: _not deployed yet_.  
GitHub repository: _not published yet_.

## Tests and status

Automated suites use Vitest. Backend API tests run against `mongodb-memory-server` as a one-node replica set, so transaction tests never use Atlas or customer data. The frontend suite uses React Testing Library and mocks HTTP requests.

```powershell
Set-Location .\backend
npm test
npm run build

Set-Location ..\frontend
npm test
npm run build
```

Backend coverage includes catalog APIs, search/filter/sort, invalid IDs, checkout validation, stock rejection, database-priced order creation, inventory reduction, transactions, and order retrieval. Frontend coverage includes product and detail rendering, cart add/update/remove/persistence/total behavior, checkout validation and submission, and saved order summary rendering. Live Atlas connectivity and deployment remain environment-specific checks.
