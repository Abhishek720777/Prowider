# Prowider – Lead Generation & Automatic Distribution System

## Project Structure
```
Prowider/
  backend/     # Spring Boot 3.4, Spring Data JPA, PostgreSQL, WebSockets (STOMP), JWT (httpOnlyCookie)
  frontend/    # Next.js App Router, Standard CSS (src/styles/), SockJS + STOMP
```

## Setup & Installation

### 1. Database (PostgreSQL)
Create a PostgreSQL database named `prowider`:
```sql
CREATE DATABASE prowider;
```

### 2. Backend (`backend/`)
Copy `backend/.env.example` to `backend/.env` (or export environment variables):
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
- All lead submissions execute inside a `@Transactional` boundary.
- `Provider` rows are locked in deterministic `id ASC` order using `PESSIMISTIC_WRITE` (`SELECT ... FOR UPDATE`), preventing deadlocks and race conditions during simultaneous requests (e.g., 20 concurrent leads).
- Mandatory providers are checked first; if any mandatory provider is inactive or out of quota, the lead is saved as `PENDING_ALLOCATION` with `pending_reason` recorded.
- Remaining providers are selected via persistent round-robin stored in `rotation_states`.

## Webhook Security & Duplicate Prevention
- `POST /api/webhook/payment-success` verifies `X-Webhook-Signature` using HMAC-SHA256 with `WEBHOOK_SECRET`.
- `payment_events.event_id` has a database unique constraint; repeated webhook calls for the same `eventId` are ignored idempotently without resetting quotas.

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
