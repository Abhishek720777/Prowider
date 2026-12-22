# Prowider – Lead Generation & Automatic Distribution System

## Live Demo & Repository
- **Live Frontend (Vercel)**: https://frontend-ten-navy-32.vercel.app
- **Live Backend API (AWS EC2 + Caddy HTTPS)**: https://prowider.duckdns.org

## Project Structure
```
Prowider/
  backend/     # Spring Boot 3.4, Spring Data JPA, PostgreSQL, WebSockets (STOMP), JWT (httpOnlyCookie), Dockerfile
  frontend/    # Next.js App Router, Standard CSS (src/styles/), SockJS + STOMP
```

## Architecture & Flow Diagram
```mermaid
flowchart LR
    U[Customer / Admin Browser] -->|HTTPS| V[Vercel: Next.js Frontend]
    V -->|REST API + httpOnly JWT| C[AWS EC2: Caddy HTTPS Proxy]
    V <-->|WSS / SockJS| C
    C -->|HTTP :8080| B[Docker: Spring Boot Backend]
    B -->|JPA + Pessimistic Locks| R[(AWS RDS: PostgreSQL)]
```

## Deployment Details
1. **Database (AWS RDS PostgreSQL)**:
   - Managed PostgreSQL instance (`prowider` database) with public/VPC security group access on port `5432`.
2. **Backend (AWS EC2 + Docker + Caddy)**:
   - Multi-stage `backend/Dockerfile` builds and runs `prowider-backend-1.0.0.jar` on port `8080`.
   - **DuckDNS** (`prowider.duckdns.org`) + **Caddy** reverse proxy provides automatic Let's Encrypt HTTPS (`443` -> `localhost:8080`) for secure `httpOnly` cookies and `wss://` WebSockets.
   - Configured via environment variables (`DATABASE_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `WEBHOOK_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `CORS_ALLOWED_ORIGINS`, `COOKIE_SECURE`).
3. **Frontend (Vercel)**:
   - Deployed from `frontend/` root directory with `NEXT_PUBLIC_API_URL=https://prowider.duckdns.org`.

## Prerequisites & Environment Variables

### Prerequisites
- **Java**: JDK 21+ (tested with Java 21 / 25)
- **Maven**: 3.9+
- **Node.js**: 20+ (tested with v22.18.0) & npm 10+
- **PostgreSQL**: 15+ (local or AWS RDS)
- **Docker**: 24+ (for containerized backend deployment)

### Environment Variables
**Backend (`backend/.env`)**:
| Variable | Description | Default / Example |
|---|---|---|
| `PORT` | Backend server port | `8080` |
| `DATABASE_URL` | PostgreSQL JDBC URL | `jdbc:postgresql://localhost:5432/prowider` |
| `DB_USERNAME` | PostgreSQL username | `postgres` |
| `DB_PASSWORD` | PostgreSQL password | `postgres` |
| `JWT_SECRET` | HMAC key for JWT (min 32 chars) | `prowider-super-secret-jwt-key-...` |
| `JWT_EXPIRATION_MS` | JWT expiry in ms | `86400000` |
| `WEBHOOK_SECRET` | Shared secret for HMAC-SHA256 webhook verification | `prowider-webhook-shared-secret-2026` |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origin(s) | `http://localhost:3000` |
| `ADMIN_USERNAME` | Admin login username for `/test-tools` | `admin` |
| `ADMIN_PASSWORD` | Admin login password for `/test-tools` | `admin123` |
| `COOKIE_SECURE` | Set `true` in production HTTPS | `false` |

**Frontend (`frontend/.env.local`)**:
| Variable | Description | Default / Example |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Backend base URL (REST + WebSockets) | `http://localhost:8080` |

## Local Setup & Installation

### 1. Database (PostgreSQL)
Create a PostgreSQL database named `prowider`:
```sql
CREATE DATABASE prowider;
```

### 2. Backend (`backend/`)
Copy `backend/.env.example` to `backend/.env` and set your PostgreSQL credentials:
```bash
cd backend
mvn spring-boot:run
```
On startup, `DataSeeder` idempotently seeds 3 services (`SERVICE_1`, `SERVICE_2`, `SERVICE_3`), 8 providers (`Provider 1`–`Provider 8` with monthly quota 10), and persistent `RotationState` records.

### 3. Frontend (`frontend/`)
Copy `frontend/.env.example` to `frontend/.env.local`:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000`.

## Database Design
- `services`: `id`, `code` (unique), `name`, `description`
- `providers`: `id`, `code` (unique), `name`, `monthly_quota`, `leads_received_count`, `active`, `subscription_status`
- `provider_services`: join table mapping Providers 1–4 to Service 1 & 3, and Providers 5–8 to Service 2 & 3
- `leads`: `id`, `customer_name`, `mobile_number`, `city`, `service_id`, `description`, `status` (`ALLOCATED` | `PENDING_ALLOCATION`), `pending_reason`, `created_at`
  - **Unique Constraint**: `uk_lead_mobile_service (mobile_number, service_id)` enforces the duplicate enquiry rule at the database level.
- `lead_assignments`: `id`, `lead_id`, `provider_id`, `assigned_at`, `notification_status`, `notification_error`
  - **Unique Constraint**: `uk_assignment_lead_provider (lead_id, provider_id)` prevents duplicate assignments.
- `rotation_states`: `id`, `service_code` (unique), `next_index` (persists round-robin state across restarts)
- `payment_records` & `payment_events`: tracks pending subscriptions and idempotent webhook processing (`event_id` unique).

## Lead Distribution & Concurrency
Every enquiry is automatically distributed to **exactly 3 providers** inside a single `@Transactional` boundary:
- **Service 1**: Mandatory **Provider 1** + 2 providers selected via persistent round-robin from **Providers 2, 3, 4**.
- **Service 2**: Mandatory **Provider 5** + 2 providers selected via persistent round-robin from **Providers 6, 7, 8**.
- **Service 3**: Mandatory **Providers 1 and 4** + 1 provider selected via persistent round-robin from **Providers 2, 3, 5, 6, 7, 8**.
- **Mandatory Provider Fallback**: If a mandatory provider is inactive or has exhausted their monthly quota (`10`), the system does **not** silently violate the rule—it saves the lead as `PENDING_ALLOCATION` with `pending_reason` recorded.
- **Concurrency Control**: `ProviderRepository.findAllForUpdateOrderByIdAsc()` uses `PESSIMISTIC_WRITE` (`SELECT ... FOR UPDATE` in PostgreSQL) ordered deterministically by `id ASC`. Simultaneous requests serialize cleanly at the row lock, preventing deadlocks and ensuring no provider ever exceeds their monthly quota of 10.

## Webhook Security & Duplicate Prevention
- `POST /api/webhook/payment-success` verifies `X-Webhook-Signature` using HMAC-SHA256 with `WEBHOOK_SECRET` (invalid signatures return `401 Unauthorized`).
- `payment_events.event_id` has a database unique constraint; repeated webhook calls for the same `eventId` are ignored idempotently without resetting quotas.

## Testing Guide
1. **Customer Enquiry (`/request-service`)**:
   - Submit an enquiry for `Service 1` with mobile `9999999999` → succeeds and assigns to 3 providers.
   - Submit again with `9999999999` for `Service 1` → rejected (`409 Conflict`).
   - Submit with `9999999999` for `Service 2` → succeeds.
2. **Real-Time Dashboard (`/dashboard`)**:
   - Open `/dashboard` in one tab and `/request-service` in another. Submit a lead and observe `/dashboard` update automatically via WebSockets without refreshing.
3. **Admin Test Tools (`/test-tools`, protected by JWT `httpOnly` cookie via `/login` — Demo credentials: `admin` / `admin123`)**:
   - **Generate 10 / 20 Simultaneous**: Fires concurrent threads to verify quota caps (`10/10`) and zero race conditions.
   - **Toggle Provider Active**: Deactivate `Provider 1`, submit a `Service 1` lead, and verify it is saved as `PENDING_ALLOCATION`; reactivate and click **Retry**.
   - **Payment Webhooks**: Test **Successful Payment** (resets quota to 10), **Failed Payment**, **Trigger Duplicate Webhook** (second call ignored), and **Test Invalid Signature** (`401 Unauthorized`).
   - **Notification Recovery**: Click **Generate Lead (Fail Notification)**, then click **Retry** under Failed Notifications.

## API Documentation
- `POST /api/leads` — Public customer enquiry submission
- `GET /api/services` — List available services
- `GET /api/dashboard/providers` — Common provider dashboard (search, filter, pagination)
- `POST /api/auth/login` / `POST /api/auth/logout` / `GET /api/auth/me` — JWT `httpOnlyCookie` auth
- `POST /api/subscribe` — Create pending subscription payment record (protected)
- `POST /api/webhook/payment-success` — Payment gateway webhook callback (HMAC-SHA256 verified)
- `POST /api/test-tools/generate-leads` — Concurrent lead load testing (protected)
- `POST /api/test-tools/simulate-payment` — Webhook simulation (protected)
- `GET /api/test-tools/pending-leads` & `POST /api/test-tools/retry-lead/{leadId}` (protected)
- `GET /api/test-tools/failed-notifications` & `POST /api/test-tools/retry-notification/{assignmentId}` (protected)
