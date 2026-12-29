# Mersal (مرسال) — Foundation Phase
**Project Setup, Repository Structure, and Architecture Foundation**
*Focused Scope: Electronic Payment & Order Status Tracking Only*

* **Project:** Mersal (مرسال) — Electronic Platform for Daily Grocery & Household Needs
* **Module Focus:** Electronic Payment (`FR-09`, `UC-03`) & Order Status Tracking (`FR-11`, `FR-07`, `FR-10`, `UC-02`)
* **Source of Truth:** `Mersal_SRS.md` (with cross-references to `01-Use-Case.md` and `02-ERD.md`)
* **Frontend:** React + TypeScript (with Arabic RTL support per SRS §4.3)
* **Backend:** NestJS + TypeScript
* **Database:** PostgreSQL
* **ORM:** Prisma
* **Backend Architecture:** Clean Architecture
* **Target Students:** IT Level 3 – Software Engineering

---

## 1. Purpose of the Foundation Phase

The Foundation Phase is the first practical stage of implementing Mersal's **Electronic Payment** and **Order Status Tracking** module. Before writing real digital wallet integrations (such as **Jaib / جيب**) or order-status transition logic, we must establish a clear, secure, and maintainable project structure.

The objective is **not** to write complete business functionality yet. It is to prepare the environment and architecture so that subsequent implementation follows a consistent engineering approach.

By the end of this phase, students should have:
1. A clean, organized repository structure (aligned with the existing `Mersal_SRS.md`, `01-Use-Case.md`, `02-ERD.md`, and `payment_and_order_tracking/` files).
2. A separate React + TypeScript frontend application prepared for Arabic/RTL UI.
3. A separate NestJS + TypeScript backend application.
4. A defined Clean Architecture structure in the backend covering **only** Electronic Payment and Order Status Tracking.
5. A defined feature-based structure in the frontend covering **only** `payments` and `order-tracking`.
6. Environment configuration files isolating database and payment-provider secrets on the backend.
7. Git hygiene configured properly (without committing `.env` secrets or touching unrelated modules).
8. Both applications running successfully.
9. A clear understanding of how the **Frontend**, **Backend**, **Database**, and **External Digital Wallet Provider (e.g., Jaib)** communicate.

> **Important Teaching Principle:** We are not creating every possible file now. We are establishing the architecture and creating the necessary folders. Actual implementation files will be added progressively when we implement each vertical slice.

---

## 2. Understanding the Mersal Scope (SRS-Aligned)

**Mersal (مرسال)** is an intermediary e-commerce platform connecting **customers**, **merchants**, and **delivery services** for daily food and household essentials.

### 2.1 Strict Module Scope
Although the full SRS covers accounts, catalog, search, cart, orders, products, delivery, notifications, and admin management, **this Foundation Phase focuses strictly on two areas**:

1. **Electronic Payment (`FR-09`, `UC-03`, `BR-04`):**
   * Integrate payment through supported digital wallets, such as **Jaib (جيب)**.
   * Send the payment request (order amount and wallet payment details required by the provider) to the external payment service provider.
   * Verify the transaction result (**success** or **failure**) returned by the provider.
   * Record and expose payment status accurately (`Pending`, `Success`, `Failed`).
   * On failure, show a clear message allowing the customer to retry or choose another payment method (`UC-03` Alternative Flow).

2. **Order Status Tracking & Updates (`FR-11`, `FR-07`, `FR-10`, `UC-02`):**
   * Store, update, and retrieve the latest recorded status of an order.
   * Support **exactly the six SRS order statuses**:
     1. **Pending Review** (`قيد المراجعة`)
     2. **Order Accepted** (`تم قبول الطلب`)
     3. **Preparing** (`قيد التجهيز`)
     4. **Out for Delivery** (`خرج للتوصيل`)
     5. **Delivered** (`تم التسليم`)
     6. **Cancelled** (`ملغي`)
   * Allow authorized roles (Merchant, Delivery Person, Admin) to update status and allow the Customer to track the latest recorded status.

### 2.2 Understanding the Actors & System Boundaries
All actors exist in the SRS and share the unified `ACCOUNT` entity (differentiated by `Account_Type`) in `02-ERD.md`. Unlike external actors, the **Payment Provider** is an external system, not a platform login user.

| Actor / External System | Role in Payment & Order Tracking | SRS / Use Case Source |
| :--- | :--- | :--- |
| **Customer (العميل)** | Selects payment method, executes wallet payment, views payment result, and tracks the latest order status (read-only) | `FR-09`, `FR-11`, `UC-01`, `UC-03` |
| **Merchant (التاجر)** | Reviews incoming orders, accepts or rejects (with reason), prepares orders, and updates order status within permissions | `FR-07`, `UC-02` |
| **Delivery Person (مسؤول التوصيل)** | Updates delivery-related order status leading up to **Delivered** (`تم التسليم`) | `FR-10`, `01-Use-Case.md` |
| **Platform Admin (مدير المنصة)** | Monitors and manages orders and operations according to admin permissions | `FR-12`, `01-Use-Case.md` |
| **Payment Provider (مزود خدمة الدفع)** | External digital wallet gateway (e.g., **Jaib / جيب**) that processes the payment and returns transaction success or failure | `FR-09`, `UC-03`, `01-Use-Case.md` |

> **Scope Reminder:** Authentication/registration (`FR-01`, `FR-02`), product browsing/search (`FR-03`, `FR-04`), shopping cart (`FR-05`), merchant product management (`FR-08`), and full notification delivery infrastructure are **outside** this phase. During this phase, treat authenticated user identity (`accountId`, `accountType`) and `orderId` as boundary inputs/contracts.

### 2.3 Approved SRS Business Rules (Do Not Invent Extra Rules)

| Area | SRS-Approved Rule | Reference |
| :--- | :--- | :--- |
| **Payment channel** | Electronic payment via supported digital wallets, such as **Jaib (جيب)** | Scope, `BR-04`, `FR-09` |
| **Payment confirmation rule** | An order is **not** considered paid until the payment provider confirms payment success | `FR-09` Acceptance Criteria |
| **Payment failure handling** | If payment fails, display a clear message so the customer can retry or choose another payment method | `UC-03` Alternative Flow |
| **Payment provider security** | Electronic payments must be secured through a trusted payment provider | SRS §4.2 (Security) |
| **No in-house banking/wallets** | The platform must **not** provide banking services or create its own electronic wallets | SRS §2.3 (Out of Scope) |
| **Supported order statuses** | Pending Review (`قيد المراجعة`), Order Accepted (`تم قبول الطلب`), Preparing (`قيد التجهيز`), Out for Delivery (`خرج للتوصيل`), Delivered (`تم التسليم`), Cancelled (`ملغي`) | `FR-11` |
| **Order status display** | Customer must always see the **latest recorded status** of the order | `FR-11` Acceptance Criteria |
| **Merchant order decision** | Merchant can accept or reject an order with a stated reason (`Rejection_Reason`), and update status per permissions | `FR-07`, `UC-02`, `02-ERD.md` |
| **Delivery completion** | Recording delivery updates the order status to **Delivered** (`تم التسليم`) | `FR-10` |
| **Language & UX** | Clear, simple Arabic-compatible UI with **RTL** layout and mobile responsiveness | SRS §4.3 (Usability), §4.5 |
| **Reliability & errors** | Preserve order/payment records without loss and display clear error messages | SRS §4.4 (Reliability) |

### 2.4 Open Design Decisions to Confirm with the Team
The SRS intentionally leaves a few technical details open. **Do not hardcode assumptions as permanent rules**—confirm them with the team before implementing business logic:

1. **One payment record vs. multiple attempts (`02-ERD.md` note #5):** The ERD models `CUSTOMER_ORDER ||--o| PAYMENT` (one payment per order), whereas `UC-03` allows retrying after a failed payment. Decide whether to update a single payment record on retry or change the relationship to `1 : 0..*` to keep full attempt history.
2. **Payment-before-acceptance policy:** The existing prototype (`payment_and_order_tracking/payment_order_tracker.dart`) blocks `accepted`, `preparing`, `outForDelivery`, and `delivered` unless `paymentStatus == success`. Confirm with the team whether a merchant can accept an order before payment succeeds (or only after).
3. **Allowed status transitions & cancellation rules:** Confirm the exact state transition matrix (e.g., whether orders must move strictly step-by-step and which roles may set `Cancelled` at each stage).
4. **Jaib (جيب) provider integration contract:** Confirm the exact API endpoint, authentication method, callback/webhook vs. polling verification flow, and sandbox credentials supplied by the wallet provider.
5. **Delivery assignment mechanism (`01-Use-Case.md` note):** Confirm how orders are assigned to a `Delivery_Person_ID` before the delivery person updates status to `Out for Delivery` / `Delivered`.

### 2.5 Existing Repository Assets
Before creating new files, note what already exists on branch `feature/emtyaz-payment`:
* `Mersal_SRS.md` — Official SRS specification.
* `01-Use-Case.md` — Mermaid Use Case diagram.
* `02-ERD.md` — Mermaid ERD (`ACCOUNT`, `CUSTOMER_ORDER`, `PAYMENT`, `DELIVERY`, `NOTIFICATION`, etc.).
* `payment_and_order_tracking/payment_order_tracker.dart` — Initial Dart prototype defining `PaymentStatus`, `OrderStatus` (with Arabic labels), a **local validation stub** `JeebPaymentService`, and `OrderTracker`.

> **Important Note on the Dart Prototype:** `JeebPaymentService` in `payment_order_tracker.dart` only validates phone length, positive amount, and a non-empty reference string locally. It does **not** verify a transaction with a real payment provider. Keep it untouched as a team reference; in the NestJS backend, real verification must occur strictly through the external payment provider gateway adapter (`FR-09`).

---

## 3. Understanding the System Architecture

```text
┌──────────────────────────────────────────────────────────┐
│               Frontend — React + TypeScript              │
│   (RTL Arabic UI: Payment checkout screen, payment       │
│    result feedback, order status tracker & update UI)    │
└────────────────────────────┬─────────────────────────────┘
                             │ HTTP / REST API
                             ▼
┌──────────────────────────────────────────────────────────┐
│               Backend — NestJS + TypeScript              │
│  (Payment initiation/verification orchestration, order   │
│   status rules, role permission checks, error handling)  │
└──────────────┬───────────────────────────┬───────────────┘
               │ Prisma ORM                │ HTTPS API / Webhook
               ▼                           ▼
┌──────────────────────────────┐  ┌──────────────────────────┐
│     PostgreSQL Database      │  │ External Wallet Provider │
│  (CUSTOMER_ORDER, PAYMENT,   │  │     (e.g., Jaib / جيب)   │
│    DELIVERY, ACCOUNT refs)   │  │  (Transaction processing │
└──────────────────────────────┘  │     & verification)      │
                                  └──────────────────────────┘
```

### 3.1 What does the frontend do?
Built using **React and TypeScript** with Arabic RTL and mobile-first styling (`SRS §4.3`, `§4.5`).
* *Example (Electronic Payment):* Shows the order total → lets the customer select a digital wallet (e.g., Jaib) and submit required wallet details → sends the request to the **backend** → displays **Pending**, **Success**, or **Failure** (with a retry option).
* *Example (Order Tracking):* Requests the order's current status from the **backend** → renders the latest status badge/timeline (`قيد المراجعة` → `تم قبول الطلب` → `قيد التجهيز` → `خرج للتوصيل` → `تم التسليم`, or `ملغي`).

### 3.2 What does the backend do?
Built using **NestJS and TypeScript**.
* *Example (Verify Payment):* Receives payment initiation or callback request → validates input → calls the **Payment Provider** gateway adapter → verifies success or failure from the provider response → updates the `PAYMENT` record via Prisma → returns the confirmed payment status.
* *Example (Update Order Status):* Receives status update request → validates the requested `OrderStatus` and the actor's role permissions → checks allowed transition rules → persists the updated status (and `Rejection_Reason` if rejected) → returns the updated status.

### 3.3 What does the database do?
Built using **PostgreSQL** via **Prisma ORM**. Stores persistent records aligned with `02-ERD.md`:
* `PAYMENT` (`Payment_ID`, `Order_ID`, `Amount`, `Payment_Method`, `Payment_Status` — plus provider reference/timestamp fields once confirmed for reconciliation).
* `CUSTOMER_ORDER` (`Order_ID`, `Customer_ID`, `Merchant_ID`, `Order_Status`, `Order_Total`, `Rejection_Reason`).
* `DELIVERY` (`Delivery_ID`, `Order_ID`, `Delivery_Person_ID`, `Delivery_Status`, `Delivery_Date`).
* **Rule 1:** The frontend must **never** connect directly to PostgreSQL.
* **Rule 2:** The frontend must **never** talk directly to the Jaib provider API using secret credentials or self-declare a payment as `Success`. All verification must go through the backend (`FR-09`).

---

## 4. Creating the Root Project Structure

Keep the frontend, backend, and documentation organized inside the repository.

### 4.1 Proposed Root Structure
```text
project_gitgrope/                     (or mersal/ root repository)
│
├── frontend/                         # React + TypeScript (Payments & Order Tracking UI)
├── backend/                          # NestJS + TypeScript (Clean Architecture)
├── docs/
│   ├── requirements/                 # Approved SRS (e.g., Mersal_SRS.md)
│   ├── diagrams/                     # Use Case & ERD (e.g., 01-Use-Case.md, 02-ERD.md)
│   ├── database/                     # ERD mapping & Prisma schema notes
│   └── api/                          # Payment & Order Tracking REST endpoint specs
├── payment_and_order_tracking/       # Existing Dart prototype (reference only)
├── README.md
└── .gitignore
```

> **Note:** Coordinate with your Git group before moving existing root files (`Mersal_SRS.md`, `01-Use-Case.md`, `02-ERD.md`) into `docs/` so you do not break links or cause unnecessary merge conflicts on other teammates' branches.

### 4.2 Explanation of Each Folder

| Folder / File | Responsibility |
| :--- | :--- |
| `frontend/` | React application for payment & order tracking screens |
| `backend/` | NestJS application with Clean Architecture layers |
| `docs/requirements/` | Stores the approved `Mersal_SRS.md` |
| `docs/diagrams/` | Stores `01-Use-Case.md`, `02-ERD.md`, and architecture diagrams |
| `docs/database/` | Documents `PAYMENT`, `CUSTOMER_ORDER`, and `DELIVERY` schema decisions |
| `docs/api/` | Documents REST APIs for payment initiation/verification and order tracking |
| `README.md` | Explains the module, SRS scope, environment setup, and run commands |
| `.gitignore` | Prevents committing `node_modules/`, build outputs, and `.env` secrets |

### 4.3 Create the Folders
From the repository root, create the documentation folders:

```powershell
# Windows PowerShell
New-Item -ItemType Directory -Force -Path docs/requirements, docs/diagrams, docs/database, docs/api | Out-Null
```

*(On macOS/Linux/Git Bash, use `mkdir -p docs/requirements docs/diagrams docs/database docs/api`.)*

---

## 5. Backend Foundation — NestJS

### 5.1 What is NestJS?
NestJS is a Node.js framework for building structured server-side applications using TypeScript. It supports Modules, Controllers, Services/Providers, Dependency Injection, Guards, Pipes, and Exception Filters. We will organize the payment and order-tracking backend using **Clean Architecture**.

### 5.2 Initialize the Backend
First, install the NestJS CLI globally if not already installed:
```bash
npm install -g @nestjs/cli
```
*(Windows PowerShell note: if script execution policy blocks `npm.ps1`, use `npm.cmd` instead of `npm`, and `npx.cmd` instead of `npx`.)*

From the repository root, scaffold and test the backend:
```bash
nest new backend
# Choose npm as package manager

cd backend
npm run start:dev
```
Verify the default endpoint in your browser or API client (`http://localhost:3000`).

---

## 6. Backend Clean Architecture Structure

We organize the backend into four layers strictly scoped to **Electronic Payment** and **Order Status Tracking**:
1. **Domain**
2. **Application**
3. **Infrastructure**
4. **Presentation**

### 6.1 Proposed Backend Structure
```text
backend/
│
├── prisma/
│   └── schema.prisma
│
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   │
│   ├── domain/
│   │   ├── entities/                 # Planned: payment.entity.ts, order-tracking.entity.ts
│   │   ├── enums/                    # Planned: payment-status.enum.ts, order-status.enum.ts, payment-method.enum.ts
│   │   ├── interfaces/               # Planned: domain contracts if needed
│   │   └── exceptions/               # Planned: invalid-status-transition.exception.ts, payment-verification.exception.ts
│   │
│   ├── application/
│   │   ├── use-cases/                # Planned: initiate-payment, verify-payment, update-order-status, get-order-status
│   │   ├── dto/                      # Planned: application input/output DTOs
│   │   ├── interfaces/               # Planned: payment-repository.interface.ts, payment-provider.interface.ts, order-tracking-repository.interface.ts
│   │   └── services/                 # Planned: shared orchestration helpers (if needed)
│   │
│   ├── infrastructure/
│   │   ├── database/                 # Planned: prisma.service.ts
│   │   ├── repositories/             # Planned: prisma-payment.repository.ts, prisma-order-tracking.repository.ts
│   │   ├── payment-providers/        # Planned: jaib-payment.adapter.ts (external wallet integration)
│   │   └── config/                   # Planned: env/provider configuration loader
│   │
│   └── presentation/
│       ├── controllers/              # Planned: payment.controller.ts, order-tracking.controller.ts
│       ├── dto/                      # Planned: HTTP request/response DTOs
│       ├── guards/                   # Planned: role authorization boundary guards
│       ├── decorators/               # Planned: current user / role decorators
│       ├── filters/                  # Planned: global HTTP exception filter
│       └── pipes/                    # Planned: request validation pipe config
│
├── test/
├── .env
├── .env.example
└── package.json
```

> **Note:** Create only the **folders** during the Foundation Phase. The filenames listed in comments are placeholders showing where future code will live.

### 6.2 Domain Layer (Core Business Layer)
Defines core payment and order-tracking concepts independent of frameworks:
* `Payment` concept: order ID, amount, payment method (e.g., Jaib wallet), status (`PENDING`, `SUCCESS`, `FAILED`), and provider transaction reference.
* `OrderStatus` enum (matching `FR-11` exactly): `PENDING_REVIEW`, `ACCEPTED`, `PREPARING`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED` (with Arabic display labels mapped at presentation/UI boundary or metadata).
* `OrderTracking` concept: order ID, current status, optional `rejectionReason`, and status transition rules.
* Must **not** import NestJS, Prisma, HTTP/Axios, React, or Jaib SDKs.

### 6.3 Application Layer (Use Cases & Operations)
Coordinates the two target workflows without tying them to a database or a specific wallet vendor:
* `InitiatePaymentUseCase` — validates payment request and asks the payment provider gateway to start the transaction.
* `VerifyPaymentUseCase` — verifies transaction result with the provider gateway and records `SUCCESS` or `FAILED` via `PaymentRepository` (`FR-09`).
* `UpdateOrderStatusUseCase` — checks actor permission/transition rules and persists the next `OrderStatus` (and `rejectionReason` when rejected per `FR-07`).
* `GetOrderStatusUseCase` — retrieves the latest recorded status of an order (`FR-11`).
* Depends **only** on Domain models and abstract interfaces (`PaymentRepository`, `OrderTrackingRepository`, `PaymentProviderGateway`).

### 6.4 Infrastructure Layer (Technical Implementations)
Implements technical integrations required by inner layers:
* `database/` & `repositories/` — Prisma ORM access to PostgreSQL (`PAYMENT`, `CUSTOMER_ORDER`, `DELIVERY`).
* `payment-providers/` — External digital wallet adapters (e.g., `jaib-payment.adapter.ts` implementing `PaymentProviderGateway`). Keeping Jaib here means adding another wallet later requires only a new adapter—no rewrites in Domain or Application!
* `config/` — Reading `DATABASE_URL`, `JAIB_*`, and runtime settings from environment variables.

### 6.5 Presentation Layer (External Communication)
Handles HTTP communication with the React frontend (and webhook callback endpoint if the wallet provider supports webhooks):
* `payment.controller.ts` — e.g., `POST /api/payments/initiate`, `POST /api/payments/verify`, `GET /api/payments/orders/:orderId`.
* `order-tracking.controller.ts` — e.g., `GET /api/orders/:orderId/tracking`, `PATCH /api/orders/:orderId/status`.
* Delegates every operation to Application use cases; never calls Prisma or Jaib directly.

---

## 7. Understanding Dependency Direction

In Clean Architecture, **dependencies point inward**:

```text
          PRESENTATION
   (Controllers, Guards, DTOs)
                │
                ▼
           APPLICATION
 (Use Cases, Repository & Gateway
           Interfaces)
                │
                ▼
             DOMAIN
  (Payment, OrderStatus, Rules)

         INFRASTRUCTURE
(Prisma Repositories, Jaib Adapter
 — implement inner-layer contracts)
```

* **Presentation** depends on Application use cases and DTOs.
* **Application** depends on Domain concepts and abstract interfaces.
* **Domain** has zero external dependencies.
* **Infrastructure** implements Application/Domain contracts (wired using NestJS Dependency Injection).

#### ❌ Example of a Bad Design (Direct Coupling)
```typescript
class VerifyPaymentUseCase {
  constructor(
    private prisma: PrismaService,        // Coupled directly to Prisma!
    private jaibClient: JaibHttpClient,   // Coupled directly to Jaib HTTP API!
  ) {}
}
```
*Why is this problematic?* Switching database layers, testing without real wallet calls, or supporting a second digital wallet forces you to rewrite core business use cases.

#### ✅ Better Architectural Direction (Ports & Adapters)
The Application layer defines interfaces (`application/interfaces/`):
```typescript
export interface PaymentProviderGateway {
  verifyTransaction(transactionRef: string): Promise<'SUCCESS' | 'FAILED' | 'PENDING'>;
}

export interface PaymentRepository {
  updateStatus(paymentId: number, status: 'PENDING' | 'SUCCESS' | 'FAILED'): Promise<void>;
}
```
The Infrastructure layer implements them (`infrastructure/payment-providers/` and `infrastructure/repositories/`):
```typescript
export class JaibPaymentAdapter implements PaymentProviderGateway {
  async verifyTransaction(transactionRef: string) {
    // Real Jaib provider API verification will be implemented later.
    throw new Error('Not implemented yet');
  }
}

export class PrismaPaymentRepository implements PaymentRepository {
  async updateStatus(paymentId: number, status: 'PENDING' | 'SUCCESS' | 'FAILED') {
    // Real Prisma database update will be implemented later.
  }
}
```

---

## 8. Frontend Foundation — React + TypeScript

### 8.1 Initialize React
From the repository root:
```bash
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
npm run dev
```
Open the local address printed by Vite (`http://localhost:5173`).

> **SRS Usability Requirement (§4.3):** Set `dir="rtl"` and `lang="ar"` in `frontend/index.html` when building the UI so Arabic labels (`قيد المراجعة`, `تم قبول الطلب`, etc.) and forms render naturally from right to left and adapt cleanly to mobile screens (`SRS §4.5`).

### 8.2 Proposed Frontend Structure (Focused on Payment & Order Tracking)
```text
frontend/
│
├── public/
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   │
│   ├── app/
│   │   ├── router/
│   │   ├── providers/
│   │   └── layouts/
│   │
│   ├── components/
│   │   ├── ui/                       # Reusable buttons, badges, inputs, alerts
│   │   └── shared/                   # Loading spinner, error banner, empty state
│   │
│   ├── features/
│   │   ├── payments/                 # Electronic payment feature (FR-09, UC-03)
│   │   └── order-tracking/           # Order status display & update feature (FR-11, FR-07, FR-10)
│   │
│   ├── services/
│   │   └── api/                      # Shared HTTP client configured with VITE_API_BASE_URL
│   │
│   ├── hooks/
│   ├── types/
│   ├── utils/
│   └── assets/
│
└── package.json
```

### 8.3 Understanding Frontend Folders

| Folder | Responsibility |
| :--- | :--- |
| `app/` | Routing, global providers, and RTL responsive layout shell |
| `components/` | Generic `ui/` primitives and `shared/` status/error feedback components |
| `features/payments/` | Wallet selection (Jaib), payment submission, result verification display, retry UI |
| `features/order-tracking/` | Customer order status tracker (6 statuses) and authorized status-update controls |
| `services/api/` | Base API client communicating strictly with the NestJS backend |
| `hooks/` | Reusable React hooks |
| `types/` | Shared TypeScript types |
| `utils/` | Helper functions (e.g., Arabic status label formatting) |
| `assets/` | Icons and wallet logos (when approved) |

### 8.4 Feature-Based Organization Example
Add files inside each feature progressively when implementing it:

```text
features/
├── payments/
│   ├── components/                   # e.g., wallet-selector.tsx, payment-status-card.tsx
│   ├── pages/                        # e.g., checkout-payment-page.tsx, payment-result-page.tsx
│   ├── services/                     # e.g., payment-api.ts
│   ├── hooks/
│   ├── types/                        # e.g., payment.types.ts
│   └── validation/
│
└── order-tracking/
    ├── components/                   # e.g., order-status-timeline.tsx, update-status-form.tsx
    ├── pages/                        # e.g., order-tracking-page.tsx, merchant-order-status-page.tsx
    ├── services/                     # e.g., order-tracking-api.ts
    ├── hooks/
    ├── types/                        # e.g., order-status.types.ts
    └── validation/
```

---

## 9. Environment Configuration

Never hardcode database URLs, wallet endpoints, or secret keys inside source files.

### 9.1 Backend Environment
Create `backend/.env.example`:
```env
PORT=3000
FRONTEND_ORIGIN=http://localhost:5173
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/mersal_db"

# Digital Wallet Provider — Jaib (جيب) (placeholders — replace locally)
JAIB_API_BASE_URL=https://sandbox.provider-example.com
JAIB_MERCHANT_ID=YOUR_MERCHANT_ID
JAIB_API_KEY=YOUR_SECRET_API_KEY
JAIB_WEBHOOK_SECRET=YOUR_WEBHOOK_SECRET
```
Copy to a local `backend/.env` with your development values. **Never commit `.env` to Git.**

### 9.2 Frontend Environment
Create `frontend/.env.example` (and a matching local `frontend/.env`):
```env
VITE_API_BASE_URL=http://localhost:3000/api
```

> **Security Warning (SRS §4.2):** Any variable prefixed with `VITE_` is visible in the user's browser. **Never** put `DATABASE_URL`, `JAIB_API_KEY`, `JAIB_WEBHOOK_SECRET`, or any private credentials in frontend environment files.

---

## 10. Configure the Backend API Prefix

In `backend/src/main.ts`, configure a global `/api` prefix so routes stay consistent (e.g., `/api/payments/*`, `/api/orders/:orderId/tracking`, `/api/orders/:orderId/status`):

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();
```

---

## 11. Configure CORS

During local development, React (`http://localhost:5173`) and NestJS (`http://localhost:3000`) run on different origins. Enable CORS in `backend/src/main.ts` for the configured frontend origin:

```typescript
app.enableCors({
  origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
});
```
*(Do not use unrestricted `*` CORS in production.)*

---

## 12. Git and Project Hygiene

### 12.1 Root `.gitignore`
Ensure the root `.gitignore` ignores dependencies, build artifacts, and secrets (while keeping `.env.example` files tracked):

```gitignore
# Dependencies
node_modules/

# Environment secrets
.env
.env.*
!.env.example

# Build output
dist/
build/

# Test output
coverage/

# Logs
*.log

# Editor files
.vscode/
.idea/

# Operating system files
.DS_Store
Thumbs.db
```

### 12.2 Meaningful Commits (Working on `feature/emtyaz-payment`)
Make focused commits representing each milestone:
```bash
git commit -m "docs: add payment and order tracking foundation guide"
git commit -m "chore: scaffold NestJS backend with clean architecture folders"
git commit -m "chore: scaffold React frontend for payment and order tracking"
git commit -m "chore: configure env templates, api prefix, and cors"
```

---

## 13. README Template (Module Focus)

Update or add a module README documenting how to run the payment & order-tracking foundation:

```markdown
# Mersal (مرسال) — Electronic Payment & Order Status Tracking

Focused module implementing:
- Electronic payment via digital wallets (e.g., Jaib / جيب) with provider verification (`FR-09`, `UC-03`).
- Order status tracking and updates across the 6 SRS statuses (`FR-11`, `FR-07`, `FR-10`).

## Technology Stack
- React + TypeScript (Vite, Arabic RTL)
- NestJS + TypeScript (Clean Architecture)
- PostgreSQL + Prisma

## Structure
- `frontend/`: React application (`payments/`, `order-tracking/`)
- `backend/`: NestJS application (`domain/`, `application/`, `infrastructure/`, `presentation/`)
- `docs/`: SRS, Use Case, ERD, database, and API documentation

## Run Backend
```bash
cd backend
npm install
npm run start:dev
```

## Run Frontend
```bash
cd frontend
npm install
npm run dev
```
*(Run each application in a separate terminal.)*
```

---

## 14. Practical Teaching Plan

Deliver the Foundation Phase across **two 2-hour sessions (120 minutes each)**.

### Session 1 — Scope, Architecture & Setup (120 Minutes)
* **Objectives:** Review `FR-09`, `FR-11`, `UC-03`, and `02-ERD.md` boundaries; explain Frontend vs. Backend vs. Database vs. Jaib Provider; initialize React & NestJS; configure Git hygiene.
* **Deliverable:** Runnable `frontend/` and `backend/` applications alongside existing SRS/diagram files.

| Time | Teacher Activity | Student Activity |
| :--- | :--- | :--- |
| 15 min | Introduce Mersal SRS scope (`FR-09`, `FR-11`, `UC-03`) & out-of-scope rules | Confirm the 6 order statuses & payment confirmation rule |
| 15 min | Draw the 4-box architecture (React, NestJS, PostgreSQL, Jaib Provider) | Trace a payment & status-tracking request flow |
| 15 min | Organize `docs/` and review Git branch hygiene | Verify `.gitignore` and branch setup |
| 25 min | Initialize NestJS backend | Run the backend on port 3000 |
| 25 min | Initialize React + TypeScript frontend (with `dir="rtl"`) | Run the frontend on port 5173 |
| 15 min | Explain `.env.example` & why wallet secrets stay on backend | Create local `.env` files |
| 10 min | Review | Demonstrate both apps running |

### Session 2 — Clean Architecture & Feature Folders (120 Minutes)
* **Objectives:** Create Clean Architecture folders in `backend/`, define the dependency direction with `PaymentProviderGateway` and `PaymentRepository`, create `payments/` & `order-tracking/` feature folders in `frontend/`.
* **Deliverable:** Complete folder skeleton, `/api` prefix + CORS configured, and team confirmation of open SRS design decisions (§2.4).

| Time | Teacher Activity | Student Activity |
| :--- | :--- | :--- |
| 15 min | Explain the 4 Clean Architecture layers using Mersal Payment | Identify what belongs in each layer |
| 25 min | Create backend folders (`domain`, `application`, `infrastructure`, `presentation`) | Build backend folder structure |
| 20 min | Explain dependency direction (`VerifyPaymentUseCase` vs `JaibPaymentAdapter`) | Spot and fix a bad Prisma/Jaib import |
| 20 min | Explain frontend feature folders (`payments/`, `order-tracking/`) | Build frontend folder structure |
| 15 min | Configure `/api` prefix & CORS in `main.ts` | Apply and verify server startup |
| 15 min | Review open SRS design decisions (§2.4) & existing Dart prototype | Record team decisions in `docs/` |
| 10 min | Review and assign Slice 1 | Demonstrate understanding |

---

## 15. Teacher Demonstration — Where Does Each File Belong?

Use two Mersal tabletop exercises to check understanding:

| File or Responsibility | Correct Location |
| :--- | :--- |
| `Payment` business entity & `PaymentStatus` enum | `backend/src/domain/entities/` & `enums/` |
| `OrderStatus` enum (6 SRS statuses) | `backend/src/domain/enums/` |
| `InitiatePaymentUseCase` & `VerifyPaymentUseCase` | `backend/src/application/use-cases/` |
| `UpdateOrderStatusUseCase` & `GetOrderStatusUseCase` | `backend/src/application/use-cases/` |
| `PaymentRepository` & `PaymentProviderGateway` contracts | `backend/src/application/interfaces/` |
| `PrismaPaymentRepository` & `PrismaOrderTrackingRepository` | `backend/src/infrastructure/repositories/` |
| `JaibPaymentAdapter` (calls external Jaib API) | `backend/src/infrastructure/payment-providers/` |
| `PaymentController` & `OrderTrackingController` | `backend/src/presentation/controllers/` |
| Payment request & status-update HTTP DTOs | `backend/src/presentation/dto/` |
| Digital wallet checkout & result page | `frontend/src/features/payments/pages/` |
| Wallet selector & payment status card | `frontend/src/features/payments/components/` |
| Payment API client (`payment-api.ts`) | `frontend/src/features/payments/services/` |
| Customer order status tracking page | `frontend/src/features/order-tracking/pages/` |
| Order status timeline (6 Arabic labels) | `frontend/src/features/order-tracking/components/` |

**Discussion Questions:**
1. Why must the React frontend **never** call Jaib's API directly using the merchant API key or mark an order as paid?
2. Why shouldn't `VerifyPaymentUseCase` import `PrismaService` or `JaibHttpClient` directly?
3. How does `PaymentProviderGateway` make it easy to add another digital wallet later?
4. Why does `payment_order_tracker.dart`'s `JeebPaymentService` **not** satisfy `FR-09`'s acceptance criteria on its own?

---

## 16. AI-Assisted Learning Prompts

Use AI as an architectural tutor rather than generating the whole module blindly:

### Prompt 1 — Explain the Mersal Payment & Tracking Structure
> Act as a Software Engineering instructor. We are building ONLY the Electronic Payment (digital wallets like Jaib) and Order Status Tracking (6 statuses: Pending Review, Order Accepted, Preparing, Out for Delivery, Delivered, Cancelled) module for Mersal using React + TypeScript, NestJS + TypeScript, PostgreSQL, Prisma, and Clean Architecture. Explain every folder in our backend and frontend: (1) Responsibility, (2) A Mersal example, (3) What must NOT go inside it, and (4) How it communicates with other folders. Do not generate the complete application.

### Prompt 2 — Review Clean Architecture & Payment Isolation
> Act as a Senior Software Architect. Review the following NestJS structure for Mersal's Payment and Order Tracking module. Verify: (1) Domain has zero Prisma/NestJS/Jaib imports, (2) Application use cases depend only on `PaymentRepository`, `OrderTrackingRepository`, and `PaymentProviderGateway` interfaces, (3) External Jaib HTTP logic lives strictly inside `infrastructure/payment-providers/`, and (4) Controllers only validate/delegate HTTP requests. List issues, security risks, and minimal fixes.

### Prompt 3 — Review Frontend Payment & Tracking Structure
> Act as a Senior React and TypeScript Developer. Review our Mersal frontend structure (`features/payments/` and `features/order-tracking/`). Check: (1) Separation of UI primitives from feature components, (2) Consistent API layer using `VITE_API_BASE_URL`, (3) Readiness for Arabic RTL and mobile responsiveness (`SRS §4.3`, `§4.5`), and (4) Zero leaked payment-provider secrets. Recommend only practical improvements.

### Prompt 4 — Check a Dependency or Business Rule
> Act as a Clean Architecture & Security instructor. Evaluate whether this dependency or rule matches Mersal's SRS (`FR-09`, `FR-11`, `UC-03`): `[INSERT CODE / IMPORT / FLOW]`. Explain: (1) Which layer owns the contract, (2) Which layer implements it, (3) Whether it violates payment verification security or scope boundaries, and (4) A corrected design if needed.

---

## 17. Foundation Phase Acceptance Checklist

* **Repository & Docs:** Root structure organized; `frontend/` and `backend/` are separate apps; `docs/` folders exist; existing SRS/Use-Case/ERD/Dart files preserved safely; `.gitignore` and `README.md` configured.
* **Backend:** NestJS runs cleanly; Clean Architecture folders exist; `/api` prefix and CORS configured; `backend/.env.example` contains DB and Jaib placeholder variables; real `.env` untracked.
* **Frontend:** React + TypeScript runs cleanly; `features/payments/` and `features/order-tracking/` exist; `VITE_API_BASE_URL` configured; no provider keys or DB credentials exposed; ready for Arabic RTL.
* **SRS Alignment:** Team confirms the 6 exact order statuses (`FR-11`), confirms that payment is only marked paid after **provider verification** (`FR-09`), and logs the open design decisions from §2.4.
* **Understanding:** Students can explain why React cannot connect to PostgreSQL or self-confirm payment, why Jaib lives in `infrastructure/payment-providers/`, and where each payment/tracking file belongs.

---

## 18. Assessment Rubric

| Assessment Item | Marks |
| :--- | :--- |
| Root repository, docs organization, and Git hygiene | 10 |
| React + TypeScript frontend initialized (RTL-ready) and running | 15 |
| NestJS + TypeScript backend initialized (`/api` + CORS) and running | 15 |
| Backend Clean Architecture structure & provider adapter separation | 25 |
| Frontend `payments/` & `order-tracking/` structure and explanation | 15 |
| Environment configuration & payment secret security | 10 |
| README, SRS traceability, and team demonstration | 10 |
| **Total** | **100** |

---

## 19. Common Mistakes to Prevent

1. **Trusting the frontend to mark an order as paid:** Payment success must **always** be verified server-side with the payment provider (`FR-09`).
2. **Calling the Jaib API directly from React:** Exposes secret merchant credentials in the browser (`SRS §4.2`).
3. **Treating local validation as real verification:** Checking phone length and positive amount (as in the Dart stub) is input validation—not provider verification.
4. **Coupling Domain or Use Cases to Prisma or Jaib:** Keep database and wallet provider code behind interfaces in `infrastructure/`.
5. **Allowing any user to change order status:** Enforce role-based permissions (`Merchant`, `Delivery Person`, `Admin`) on the backend; `Customer` only tracks status (`FR-11`).
6. **Putting payment logic directly inside controllers:** Controllers only translate HTTP requests to use cases.
7. **Building out-of-scope features:** Do not add in-house digital wallets, banking logic, live chat, coupons, or product/cart modules in this phase.
8. **Creating dozens of empty files prematurely:** Create folders now; add files one vertical slice at a time.

---

## 20. What Comes After the Foundation Phase?

Next, implement **two small vertical slices** in order, confirming the open decisions in §2.4 first:

### Vertical Slice 1 — Electronic Payment (Jaib / جيب) (`FR-09`, `UC-03`)
1. Define `Payment`, `PaymentStatus` (`PENDING`, `SUCCESS`, `FAILED`), and `PaymentMethod` in `domain/`.
2. Define `PaymentRepository` and `PaymentProviderGateway` interfaces in `application/interfaces/`.
3. Implement `InitiatePaymentUseCase` and `VerifyPaymentUseCase`.
4. Implement `PrismaPaymentRepository` and `JaibPaymentAdapter` (starting with a clearly labeled sandbox/mock adapter behind the interface until real Jaib credentials are provided).
5. Build `PaymentController`, DTOs, and NestJS DI wiring.
6. Connect the React `features/payments/` checkout & retry UI and verify both **success** and **failure** flows.

### Vertical Slice 2 — Order Status Tracking & Updates (`FR-11`, `FR-07`, `FR-10`)
1. Define `OrderStatus` (all 6 SRS statuses) and transition/permission rules in `domain/`.
2. Define `OrderTrackingRepository` in `application/interfaces/`.
3. Implement `UpdateOrderStatusUseCase` (including `Rejection_Reason` for rejections) and `GetOrderStatusUseCase`.
4. Implement `PrismaOrderTrackingRepository` mapped to `CUSTOMER_ORDER` (and `DELIVERY` where applicable).
5. Build `OrderTrackingController`, authorization guards, and DI wiring.
6. Connect the React `features/order-tracking/` RTL status timeline and update controls, and verify every status end-to-end.

> **Final Teaching Principle:** The objective of the Foundation Phase is not to memorize folder names, but to answer three questions for every payment and order-tracking responsibility:
> 1. *Where should this responsibility live?*
> 2. *Why does it belong there?*
> 3. *How does it communicate securely with the rest of the system?*
