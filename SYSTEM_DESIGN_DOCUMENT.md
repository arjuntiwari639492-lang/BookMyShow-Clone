# CinePass (BookMyShow Clone) — Comprehensive System Design Document
## B.Tech Full Stack Development & System Design Semester Project

---

## Document Metadata
- **Project Title:** CinePass: Scalable Movie & Entertainment Ticketing System
- **Academic Context:** B.Tech Computer Science & Engineering (Full-Stack & System Design)
- **Author:** Student Engineer
- **Architectural Reference:** BookMyShow Distributed Ticketing Architecture
- **Document Version:** 1.0.0 (Production & Academic Evaluation Edition)
- **Date:** November 2026

---

# Table of Contents
1. [Project Introduction & Problem Statement](#1-project-introduction--problem-statement)
2. [Requirements Engineering](#2-requirements-engineering)
3. [Complete Project & Codebase Audit (Part 1)](#3-complete-project--codebase-audit-part-1)
4. [System Design Core Concepts Matrix (Part 2)](#4-system-design-core-concepts-matrix-part-2)
5. [High-Level Design (HLD) & Architectural Diagrams (Part 3)](#5-high-level-design-hld--architectural-diagrams-part-3)
6. [Low-Level Design (LLD) & Component Architecture](#6-low-level-design-lld--component-architecture)
7. [Database Design, Normalization & ER Modeling (Part 5)](#7-database-design-normalization--er-modeling-part-5)
8. [Critical System Design Workflows & Scenarios (Part 6)](#8-critical-system-design-workflows--scenarios-part-6)
9. [Scalability, Production Evolution & Future Roadmap (Part 7)](#9-scalability-production-evolution--future-roadmap-part-7)
10. [Limitations & Trade-Offs](#10-limitations--trade-offs)
11. [Comprehensive Viva Voce Examination Guide (30+ Q&A) (Part 9)](#11-comprehensive-viva-voce-examination-guide-30-qa-part-9)

---

# 1. Project Introduction & Problem Statement

### 1.1 Project Introduction
**CinePass** is a full-stack, enterprise-grade cinema and live entertainment ticket booking platform designed to replicate and modernize the core architectural workflows of **BookMyShow**. It provides an end-to-end user experience encompassing real-time multi-city event discovery, movie catalog browsing, multiplex schedule filtering, interactive visual cinema hall seat selection, conflict-free ticket reservation, and instant digital M-Ticket generation equipped with verifiable entry QR codes.

### 1.2 Problem Statement
Online ticketing platforms face extreme system design challenges:
1. **High Concurrency & Flash Traffic:** When blockbuster movies open advance bookings (e.g., *Avengers*, *Oppenheimer*, *Jawan*), tens of thousands of concurrent users attempt to select and book the exact same high-demand seats within milliseconds.
2. **Double-Booking Vulnerability:** Without strict transactional isolation and concurrency control, two distinct transactions could read a seat as available simultaneously and commit reservations for both users, causing severe operational failure and physical overbooking at the cinema hall.
3. **Multi-Dimensional Query Filtering:** Users search across three intersecting dimensions: Geographic Location (City/Suburbs), Temporal Dimension (Dates/Showtimes), and Venue Attributes (IMAX, 4DX, Dolby Atmos, Cinema Chains).
4. **Decoupled User Experience:** Modern booking demands zero page reloads, optimistic UI feedback, responsive seat matrix interaction on mobile and desktop, and reliable ticket delivery.

### 1.3 Project Objectives
- Architect a clean **Three-Tier Modular Application** strictly separating Presentation, Business Logic, and Data Persistence.
- Implement a **Relational Schema** enforcing 3rd Normal Form (3NF) with referential integrity, foreign key constraints, and performance indexes.
- Build an **Atomic Seat Reservation Engine** that deterministically prevents double-booking race conditions.
- Implement **Stateless JWT Authentication** with cryptographic password hashing via `bcryptjs`.
- Deliver a responsive, mobile-first frontend styled with Tailwind CSS and powered by React 18 and Vite.

---

# 2. Requirements Engineering

### 2.1 Functional Requirements (FR)
- **FR-01: Movie Catalog & Discovery:** Users can browse hero banners, recommended blockbusters, weekly premieres, and upcoming releases.
- **FR-02: Live Multi-City Filtering:** Users can dynamically switch cities (Mumbai, Delhi-NCR, Bengaluru, Hyderabad, Chennai, Kolkata, Pune) to view locally scheduled shows.
- **FR-03: Real-Time Debounced Search:** Users can search across titles, synopses, and genre keywords with auto-suggest dropdowns.
- **FR-04: Theatrical Showtime Scheduling:** Users can inspect cinemas, screen technologies (IMAX 3D, 2D, Dolby Atmos), and showtime slots for selected dates.
- **FR-05: Visual Interactive Seat Matrix:** Cinema hall seating layout categorized into tiers (VIP/Recliner, Premium, Classic) with real-time availability states (Available, Selected, Sold).
- **FR-06: Atomic Ticket Reservation:** Reservation engine verifies seat conflict freedom and locks tickets atomically upon checkout.
- **FR-07: Digital M-Ticket & QR Pass:** Generation of printable/downloadable digital tickets with high-resolution entry QR codes and reference IDs.
- **FR-08: User Authentication & Profile:** Secure sign-up, login, session validation, and 1-click test demo sign-in.
- **FR-09: Live Entertainment & Plays:** Curated categories for Stand-up Comedy, Theatre, Music Concerts, and Workshops.
- **FR-10: Booking History & Cancellation:** Authenticated users can review past bookings, inspect tickets, or cancel reservations.

### 2.2 Non-Functional Requirements (NFR)
- **NFR-01: Data Consistency (ACID):** Seat reservation operations must maintain strict consistency; a seat cannot be committed to more than one active booking.
- **NFR-02: Low Latency API Response:** Catalog retrieval, showtime queries, and seat availability checks must respond in under 50ms locally.
- **NFR-03: Security & Hashing:** Sensitive credentials must never be stored in plaintext. Passwords salted and hashed with `bcrypt` (10 rounds); APIs secured using JWT bearer tokens.
- **NFR-04: High Availability Architecture:** Stateless API backend design permitting future horizontal replication behind reverse proxies/load balancers.
- **NFR-05: Usability & Mobile Responsiveness:** Fully responsive UI/UX down to 320px mobile viewports without horizontal layout breakage.

---

# 3. Complete Project & Codebase Audit (Part 1)

### 3.1 Overall Architecture Pattern
The project adopts a **Decoupled Client-Server Monorepo** pattern:
- **`client/`**: React Single Page Application (SPA) bundled with Vite. Communicates with the backend exclusively via asynchronous HTTP REST APIs.
- **`server/`**: Express.js REST API server executing on Node.js v22. Employs a layered architectural pattern (Router $\rightarrow$ Middleware $\rightarrow$ Controller $\rightarrow$ Service $\rightarrow$ Database).
- **`data/`**: Persistent relational database layer (`cinepass.db`) managed by Node.js’s native SQLite `DatabaseSync` engine in Write-Ahead Logging (WAL) mode.

```
       [Client Tier]              [Application Logic Tier]            [Database Tier]
      React 18 + Vite               Express.js REST API              SQLite (WAL Mode)
   ┌──────────────────┐           ┌──────────────────────┐          ┌─────────────────┐
   │ Components/Pages │ ◄───────► │ Controllers/Services │ ◄──────► │ Relational DB   │
   │ State / Context  │ HTTP/JSON │ Auth & Error Filters │ Prepared │ 9 Tables +      │
   │ Tailwind Styling │ (Bearer)  │ Validation Engine    │ Stmts    │ 5 B-Tree Indexes│
   └──────────────────┘           └──────────────────────┘          └─────────────────┘
```

---

### 3.2 Frontend Architecture (`client/src/`)
The frontend is engineered as a component-driven Single Page Application structured around reusable atomic elements, business feature modules, and shared global contexts.

```
client/src/
├── components/
│   ├── common/           # Universal UI widgets
│   │   ├── Navbar.jsx    # Sticky navigation, debounced search, city & user dropdown
│   │   ├── Footer.jsx    # Corporate links, partnership banner, support info
│   │   ├── CityModal.jsx # Metro city selector with search filter
│   │   ├── AuthModal.jsx # Modal for Sign In, Registration, and 1-Click Demo Login
│   │   └── Loader.jsx    # Branded spinner with popcorn indicator
│   ├── home/             # Discovery widgets
│   │   ├── HeroBannerSlider.jsx # Automated auto-cycling hero carousel with backdrop overlay
│   │   ├── EntertainmentCards.jsx # Horizontal category scrollable tiles
│   │   ├── MovieSlider.jsx      # Reusable poster slider (supports light & dark themes)
│   │   └── PremiereBanner.jsx   # Dark-themed RuPay premiere section
│   ├── movie/            # Movie details widgets
│   │   ├── MovieHero.jsx        # Backdrop header with format tags and book/rent/buy triggers
│   │   ├── CastSlider.jsx       # Headshots and character roles
│   │   ├── OffersSection.jsx    # Promotional card discount banners
│   │   ├── RentBuyModal.jsx     # Streaming digital purchase checkout modal
│   │   └── ReviewsSection.jsx   # Audience ratings list and review submission form
│   └── booking/          # Theatrical booking engine
│       ├── ShowtimePicker.jsx   # Date strip selector & cinema list with time pills
│       ├── SeatMatrix.jsx       # Curved cinema screen hall with tiered seat grid
│       └── CheckoutModal.jsx    # Order summary, fee computation, and payment modal
├── context/
│   ├── AuthContext.jsx   # Global user state, JWT tokens, login/register/logout actions
│   ├── CityContext.jsx   # Selected city state synchronized with localStorage
│   └── BookingContext.jsx# Active show, selected seat array, price calculation engine
├── layouts/
│   └── MainLayout.jsx    # Structural shell wrapping Navbar, Content, Footer, and Global Modals
├── pages/
│   ├── HomePage.jsx          # Root landing page aggregating discovery carousels
│   ├── MovieDetailPage.jsx   # Detailed synopsis, offers, cast, and review page
│   ├── ShowtimesPage.jsx     # Date picker & cinema hall schedule listing
│   ├── SeatSelectionPage.jsx # Cinema hall visual seat selector & checkout trigger
│   ├── TicketPage.jsx        # Digital printable M-Ticket with entry QR code
│   ├── PlaysPage.jsx         # Live theatre, comedy, and music festival catalog
│   ├── MyBookingsPage.jsx    # Authenticated user booking history & cancellation
│   └── NotFoundPage.jsx      # Branded 404 error page
├── services/
│   └── api.js            # Centralized API fetch wrapper with automatic JWT injection
└── styles/
    └── index.css         # Tailwind directives, custom scrollbars, and keyframe animations
```

---

### 3.3 Backend Architecture (`server/src/`)
The backend is organized into a modular **Layered Architecture (Separation of Concerns)**:

```
server/src/
├── config/
│   ├── env.js           # Centralized environment variable loader (PORT, JWT_SECRET, DB_PATH)
│   └── db.js            # Native SQLite DatabaseSync initialization, schema definition, indexes
├── controllers/         # Business logic & HTTP request/response handlers
│   ├── authController.js     # User registration, bcrypt verification, JWT generation, demo login
│   ├── movieController.js    # Catalog retrieval, search filtering, details, cast, similar titles
│   ├── theaterController.js  # City listings, multiplex lookups, showtimes, seat layout generator
│   ├── bookingController.js  # Atomic conflict checking, price calculation, QR ticket generation
│   ├── eventController.js    # Live plays, comedy gigs, and workshop catalog handlers
│   └── reviewController.js   # Audience review retrieval and submission
├── middleware/          # Cross-cutting concerns
│   ├── authMiddleware.js     # JWT Bearer verification (requireAuth, optionalAuth, requireAdmin)
│   ├── errorMiddleware.js    # Centralized 404 resource handler and global 500 error handler
│   └── validationMiddleware.js# Parameter and request payload validator
├── routes/              # Express endpoint mapping
│   ├── authRoutes.js         # /api/auth/* endpoints
│   ├── movieRoutes.js        # /api/movies/* endpoints
│   ├── theaterRoutes.js      # /api/theaters/* endpoints
│   ├── bookingRoutes.js      # /api/bookings/* endpoints
│   ├── eventRoutes.js        # /api/events/* endpoints
│   ├── reviewRoutes.js       # /api/reviews/* endpoints
│   └── index.js              # Aggregated API router + /api/health endpoint
├── services/
│   └── seedService.js   # Curated seed dataset for movies, cast, cinemas, screens, shows, events
├── scripts/
│   ├── seed.js               # Standalone database seed CLI runner
│   └── testControllers.js    # Automated in-memory test suite verifying all 20+ operations
├── app.js               # Express application configuration, CORS, JSON parser, route binding
└── server.js            # Server entry point, database auto-bootstrapper, and HTTP listener
```

---

### 3.4 User vs. Admin Backend Analysis
- **User Backend (Implemented):** Complete suite of public and customer-facing endpoints for discovery, searching, booking tickets, paying, viewing tickets, and managing profile reservations.
- **Admin Backend (Partially Implemented / Proposed):**
  - *Implemented in Code:* The database schema contains a `role` attribute in the `users` table (`'user'` vs `'admin'`). A default administrator (`admin@cinepass.com`) is pre-seeded. The `authMiddleware.js` contains a dedicated `requireAdmin` guard that enforces role-based access control (RBAC).
  - *Proposed / Future Improvement:* A dedicated Admin Controller and separate Admin Dashboard UI portal (or separate microservice) for cinema managers to upload movie assets, define screen configurations, create show schedules, and view revenue analytics.

---

### 3.5 Database & Persistence Architecture
- **Engine:** Node.js native `node:sqlite` (`DatabaseSync`).
- **Storage:** File-based relational storage at `server/data/cinepass.db`.
- **Concurrency Mode:** WAL (`PRAGMA journal_mode = WAL;`) allowing concurrent readers to execute without blocking writers.
- **Referential Integrity:** `PRAGMA foreign_keys = ON;` with `ON DELETE CASCADE` on child entities.
- **Query Execution:** Parameterized prepared statements (`db.prepare('...').run()` and `.all()`) protecting against SQL injection vulnerabilities.

---

# 4. System Design Core Concepts Matrix (Part 2)

The following comprehensive evaluation matrix analyzes how fundamental system design principles are manifested in the actual project codebase versus planned production evolutions:

| # | System Design Component | Purpose in Architecture | Implementation Status | How It Works in CinePass | Relevant Source Files | Future Improvements Required |
|:---|:---|:---|:---|:---|:---|:---|
| **1** | **Client-Server Architecture** | Decouple client presentation from business logic & persistence | **Implemented** | React client on port 5173 communicates with Express API on port 5001 via HTTP REST and JSON. | `client/src/services/api.js`<br>`server/src/app.js` | Introduce automated API versioning (`/api/v1/`). |
| **2** | **Three-Tier Architecture** | Separate Presentation, Business Logic, and Data Storage tiers | **Implemented** | Tier 1: React UI Components.<br>Tier 2: Express Controllers & Services.<br>Tier 3: Relational SQLite DB. | `client/src/pages/`<br>`server/src/controllers/`<br>`server/src/config/db.js` | Run Tier 2 on Docker containers and Tier 3 on managed RDS. |
| **3** | **Modular Architecture** | Enforce Separation of Concerns (SoC) for maintainability | **Implemented** | Layered backend (Routes $\rightarrow$ Middleware $\rightarrow$ Controllers $\rightarrow$ Services). Modular React components. | `server/src/routes/`<br>`server/src/controllers/`<br>`client/src/components/` | Package features into domain modules (User, Movie, Booking). |
| **4** | **Monolithic vs Microservices** | System organization and operational deployment strategy | **Implemented (Modular Monolith)** | Built as a unified modular monolith backend. Avoids network latency and distributed transaction complexity. | Entire `server/` directory | Decompose into microservices (Auth, Catalog, Booking, Payment). |
| **5** | **REST API Architecture** | Standardized stateless client-server HTTP communication | **Implemented** | Uses standard HTTP verbs (`GET`, `POST`, `PATCH`), resource-based URIs, and status codes (200, 201, 400, 401, 409). | `server/src/routes/*.js`<br>`server/src/controllers/*.js` | Generate OpenAPI / Swagger interactive documentation. |
| **6** | **Database Normalization** | Eliminate redundancy and ensure relational integrity | **Implemented (3NF)** | Entities split into 3rd Normal Form (`movies`, `cast_members`, `theaters`, `screens`, `shows`, `bookings`). | `server/src/config/db.js` | Normalize `seat_numbers` into separate `booking_seats` table for micro-level seat locking. |
| **7** | **Authentication & Authorization** | Identity verification and role-based access control | **Implemented** | Passwords hashed with `bcryptjs`. Stateless JWT tokens with 7-day expiration. Role check middleware (`requireAdmin`). | `server/src/middleware/authMiddleware.js`<br>`server/src/controllers/authController.js` | Implement Refresh Token rotation and OAuth2 Google Sign-In. |
| **8** | **Database Transactions** | Ensure ACID guarantees across multi-step mutations | **Partially Implemented** | Atomic seat collision verification executed in prepared statements before booking insertion. | `server/src/controllers/bookingController.js` | Wrap check-and-insert in explicit SQL transaction (`BEGIN TRANSACTION ... COMMIT`). |
| **9** | **Concurrency Control** | Manage simultaneous access to shared finite resources | **Implemented** | In-flight booking checks active bookings for conflicting seats. Returns HTTP 409 if seat is taken. | `server/src/controllers/bookingController.js` | Implement Distributed Lock in Redis with Redlock algorithm. |
| **10** | **Seat Locking Mechanism** | Temporarily hold seats during checkout window (10 min) | **Partially Implemented (Direct Commit)** | Seats are locked upon booking creation. Conflicting attempts during checkout are blocked. | `server/src/controllers/bookingController.js` | Introduce temporary `HELD` state in cache with 10-minute TTL. |
| **11** | **Double Booking Prevention** | Guarantee no single seat is assigned to two customers | **Implemented** | Queries all non-cancelled bookings for `show_id`. Rejects conflicting seats with HTTP 409 Conflict. | `server/src/controllers/bookingController.js` | Enforce compound unique database index on `(show_id, seat_number)`. |
| **12** | **Background Job Processing** | Asynchronous task execution without blocking HTTP threads | **Proposed** | Database seeding and test suites run as standalone CLI jobs. No background cron daemon currently. | `server/src/scripts/seed.js` | Integrate `node-cron` or BullMQ with Redis to auto-release expired seat holds. |
| **13** | **Caching** | Reduce database read pressure for hot read-heavy data | **Partially Implemented (Client & OS Cache)** | Browser caching, static asset bundling, and SQLite page cache active. | `client/vite.config.js`<br>`server/src/config/db.js` | Deploy Redis in-memory cache for movie catalogs and showtime queries. |
| **14** | **Scalability (Horizontal)** | Expand system capacity by adding application instances | **Proposed** | Stateless REST backend with JWT enables trivial multi-instance deployment behind a load balancer. | `server/src/server.js` | Containerize with Docker and orchestrate with Kubernetes. |
| **15** | **Load Balancing** | Distribute traffic evenly across server replicas | **Proposed** | Client talks to single backend origin. | `client/vite.config.js` | Place Nginx or AWS Application Load Balancer (ALB) in front of Node instances. |
| **16** | **Fault Tolerance** | Maintain system operation in the presence of failures | **Implemented** | Graceful error handling in controllers with try/catch, fallback city data, and default images. | `server/src/middleware/errorMiddleware.js`<br>`client/src/context/CityContext.jsx` | Implement Circuit Breaker pattern with health probes. |
| **17** | **Centralized Error Handling** | Consistent error formatting and prevention of server crash | **Implemented** | Express global error middleware catches unhandled exceptions, logs to console, returns structured JSON. | `server/src/middleware/errorMiddleware.js` | Integrate error tracking service like Sentry or Datadog. |
| **18** | **Logging & Monitoring** | Trace incoming traffic, errors, and system performance | **Implemented** | Custom HTTP request logger tracks HTTP method, URI, status code, and latency in milliseconds. | `server/src/app.js` | Integrate Winston / Morgan with Grafana and Prometheus monitoring. |
| **19** | **Application Security** | Defend against injection, tampering, and eavesdropping | **Implemented** | SQL injection prevented by prepared statements. Passwords hashed with salt. CORS restricted. | `server/src/config/db.js`<br>`server/src/controllers/authController.js` | Add `helmet.js`, input sanitization with Zod, and rate limiting. |
| **20** | **Database Indexing** | Optimize lookup performance on high-frequency query paths | **Implemented** | 5 explicit B-Tree indexes created on `is_premiere`, `(movie_id, show_date)`, `city`, `show_id`, `user_id`. | `server/src/config/db.js` | Add compound covering indexes on `shows(theater_id, movie_id, show_date)`. |

---

# 5. High-Level Design (HLD) & Architectural Diagrams (Part 3)

### 5.1 System Overview
CinePass utilizes a **Client-Server Architecture** adhering to REST constraints. Clients execute presentation logic in the browser while delegating all business decisions, authorization checks, catalog aggregation, and transactional seat verification to the application server.

```mermaid
graph TD
    UserClient["Web Browser Client (React 18 + Vite)"]
    CDN["Static CDN / Media Hosting (TMDB & Assets)"]
    ReverseProxy["API Gateway / Reverse Proxy (Vite Proxy / Nginx)"]
    API["Express.js REST API Server (Port 5001)"]
    DB[("Relational Database (SQLite / WAL Mode)")]
    QRService["QR Code Generation Service"]

    UserClient -->|"Fetch Images & Posters"| CDN
    UserClient -->|"HTTP Requests (/api/*)"| ReverseProxy
    ReverseProxy -->|"Proxy Forwarding"| API
    API -->|"Prepared SQL Statements"| DB
    API -->|"Generate Barcode QR"| QRService
```

---

### 5.2 Three-Tier Architecture Breakdown
The application strictly enforces separation across three discrete physical and logical tiers:

```mermaid
graph TB
    subgraph Tier1["Tier 1: Presentation Tier (Client)"]
        UI_Components["React Components (Navbar, SeatMatrix, Hero)"]
        UI_Context["Context Layer (Auth, City, Booking Contexts)"]
        UI_API["Centralized API Client (api.js with JWT)"]
        UI_Components --> UI_Context --> UI_API
    end

    subgraph Tier2["Tier 2: Application Logic Tier (Server)"]
        Router["Express API Routers (/api/movies, /api/bookings, etc.)"]
        Middlewares["Middleware Pipeline (JWT Auth, Error, Validation)"]
        Controllers["Controllers (Movie, Theater, Booking, Auth)"]
        Router --> Middlewares --> Controllers
    end

    subgraph Tier3["Tier 3: Data Tier (Persistence)"]
        Engine["SQLite Engine (DatabaseSync)"]
        Storage[("cinepass.db (Tables, Foreign Keys, Indexes)")]
        Engine --> Storage
    end

    UI_API -->|"REST API over HTTP (JSON)"| Router
    Controllers -->|"SQL Prepared Statements"| Engine
```

---

### 5.3 Communication Between Components
1. **Frontend $\leftrightarrow$ Backend:** Asynchronous JSON communication initiated by client custom hooks/effects using the standard Fetch API. Client passes authorization via `Authorization: Bearer <JWT_TOKEN>`.
2. **Backend $\leftrightarrow$ Database:** Synchronous in-process native binding via `node:sqlite`. Zero network overhead, microsecond query latency, and deterministic sequential write operations.
3. **Backend $\leftrightarrow$ External Services:** The QR code engine generates verifiable cryptographic ticket links passed directly to client rendering routines.

---

### 5.4 User Request Flow (Movie Ticket Booking)
The sequence diagram below traces an end-to-end user booking request:

```mermaid
sequenceDiagram
    autonumber
    actor User as Customer (Browser)
    participant Client as React SPA (Client)
    participant Server as Express REST API
    participant DB as SQLite Relational DB

    User->>Client: Selects Movie, City & Showtime
    Client->>Server: GET /api/theaters/shows/:showId
    Server->>DB: Query show info & existing bookings
    DB-->>Server: Return seat rows & booked seat list
    Server-->>Client: Return available vs booked seat matrix
    User->>Client: Clicks seats (e.g. C1, C2) & clicks "Pay"
    Client->>Server: POST /api/bookings (showId, seats, email)
    Note over Server,DB: Concurrency Verification Phase
    Server->>DB: Query confirmed bookings for showId
    DB-->>Server: List of currently occupied seats
    alt Seat Collision Detected (Already Booked)
        Server-->>Client: HTTP 409 Conflict ("Seat C1 was just taken")
        Client-->>User: Display alert & refresh seat matrix
    else Seats are Free (Validation Success)
        Server->>DB: INSERT INTO bookings (id, ref, seats, total, QR)
        DB-->>Server: Transaction committed
        Server-->>Client: HTTP 201 Created (Booking Reference, M-Ticket data)
        Client-->>User: Redirect to /booking/ticket/:ref (Printable QR Ticket)
    end
```

---

### 5.5 Admin Request Flow (Movie Management)
The workflow below depicts how an administrator modifies catalog metadata:

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrator
    participant Client as Admin Portal / Client
    participant Auth as requireAdmin Guard
    participant Controller as Movie Controller
    participant DB as SQLite DB

    Admin->>Client: Submits "Add New Movie" form
    Client->>Auth: POST /api/movies (Bearer JWT Token)
    Auth->>Auth: Verify Token Signature & role === 'admin'
    alt Non-Admin or Invalid Token
        Auth-->>Client: HTTP 403 Forbidden ("Admin Privileges Required")
    else Authorized Admin
        Auth->>Controller: Forward sanitized request
        Controller->>DB: INSERT INTO movies (id, title, overview, ...)
        DB-->>Controller: Return created record
        Controller-->>Client: HTTP 201 Created (Movie Details)
        Client-->>Admin: Display success toast notification
    end
```

---

# 6. Low-Level Design (LLD) & Component Architecture

### 6.1 Class & Component Diagram
The class diagram below illustrates the structural relationships between the controllers, database services, and client contexts:

```mermaid
classDiagram
    class AuthController {
        +register(req, res, next)
        +login(req, res, next)
        +getMe(req, res, next)
        +demoLogin(req, res, next)
        -generateToken(user) string
    }

    class MovieController {
        +getAllMovies(req, res, next)
        +getHeroBanners(req, res, next)
        +getMovieById(req, res, next)
        +getMovieCast(req, res, next)
        +getSimilarMovies(req, res, next)
    }

    class TheaterController {
        +getCities(req, res, next)
        +getTheaters(req, res, next)
        +getMovieShowtimes(req, res, next)
        +getShowDetailsAndSeats(req, res, next)
    }

    class BookingController {
        +createBooking(req, res, next)
        +getBookingByRef(req, res, next)
        +getUserBookings(req, res, next)
        +cancelBooking(req, res, next)
        -calculatePrice(seatNumbers, show) number
    }

    class DatabaseService {
        +db: DatabaseSync
        +initializeDatabase() void
        +seedDatabase() void
    }

    class AuthContext {
        +user: Object
        +token: String
        +login(email, pass)
        +logout()
        +demoLogin()
    }

    class BookingContext {
        +selectedShow: Object
        +selectedSeats: Array
        +toggleSeat(seat)
        +calculateTotal() number
    }

    AuthController --> DatabaseService : Queries Users
    MovieController --> DatabaseService : Queries Movies & Cast
    TheaterController --> DatabaseService : Queries Shows & Screens
    BookingController --> DatabaseService : Queries & Inserts Bookings
    AuthContext ..> AuthController : Calls via API
    BookingContext ..> BookingController : Calls via API
```

---

# 7. Database Design, Normalization & ER Modeling (Part 5)

### 7.1 Entity-Relationship (ER) Diagram
The relational model captures the entertainment domain through primary keys, foreign keys, and cascading relationships:

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : "places"
    USERS ||--o{ REVIEWS : "writes"
    MOVIES ||--o{ CAST_MEMBERS : "features"
    MOVIES ||--o{ SHOWS : "scheduled in"
    MOVIES ||--o{ REVIEWS : "evaluated by"
    THEATERS ||--o{ SCREENS : "operates"
    THEATERS ||--o{ SHOWS : "hosts"
    SCREENS ||--o{ SHOWS : "exhibits"
    SHOWS ||--o{ BOOKINGS : "reserved under"

    USERS {
        TEXT id PK
        TEXT name
        TEXT email UK
        TEXT password_hash
        TEXT role
        TEXT phone
        DATETIME created_at
    }

    MOVIES {
        TEXT id PK
        TEXT title
        TEXT overview
        TEXT poster_path
        TEXT backdrop_path
        TEXT release_date
        INTEGER runtime
        REAL vote_average
        INTEGER vote_count
        TEXT genres
        TEXT languages
        INTEGER is_premiere
        INTEGER is_recommended
        INTEGER is_upcoming
        INTEGER rent_price
        INTEGER buy_price
        TEXT trailer_url
        DATETIME created_at
    }

    CAST_MEMBERS {
        TEXT id PK
        TEXT movie_id FK
        TEXT original_name
        TEXT character
        TEXT profile_path
        INTEGER order_index
    }

    THEATERS {
        TEXT id PK
        TEXT name
        TEXT city
        TEXT address
        INTEGER screens_count
    }

    SCREENS {
        TEXT id PK
        TEXT theater_id FK
        TEXT name
        INTEGER total_seats
        INTEGER rows_count
        INTEGER cols_count
    }

    SHOWS {
        TEXT id PK
        TEXT movie_id FK
        TEXT theater_id FK
        TEXT screen_id FK
        TEXT show_date
        TEXT show_time
        TEXT format
        INTEGER price_vip
        INTEGER price_premium
        INTEGER price_classic
    }

    BOOKINGS {
        TEXT id PK
        TEXT booking_reference UK
        TEXT user_id FK
        TEXT show_id FK
        TEXT seat_numbers
        REAL total_amount
        REAL convenience_fee
        TEXT payment_status
        TEXT booking_status
        TEXT qr_code
        TEXT user_email
        TEXT user_phone
        DATETIME created_at
    }

    EVENTS {
        TEXT id PK
        TEXT title
        TEXT category
        TEXT description
        TEXT image_url
        TEXT event_date
        TEXT venue
        TEXT city
        INTEGER price
        DATETIME created_at
    }

    REVIEWS {
        TEXT id PK
        TEXT movie_id FK
        TEXT user_name
        REAL rating
        TEXT comment
        DATETIME created_at
    }
```

---

### 7.2 Database Normalization Analysis
- **1st Normal Form (1NF):** Each table possesses a primary key. Columns contain atomic values. Repeated groups are eliminated into dedicated entity tables (e.g., individual `cast_members` rows rather than an unstructured array).
- **2nd Normal Form (2NF):** All non-key attributes are fully functionally dependent on the entire primary key. In `shows`, show attributes depend on `id`, while cinema details reside in `theaters`.
- **3rd Normal Form (3NF):** Transitive dependencies are removed. For instance, `shows` links to `screen_id` and `theater_id`. Screen details (total seats, rows, cols) reside in `screens` rather than duplicating theater addresses across show records.

---

### 7.3 Database Indexing Strategy
To optimize high-throughput read operations without causing write penalties, five explicit B-Tree indexes are implemented:

| Index Name | Target Table | Indexed Columns | Justification / Query Path Optimized |
|:---|:---|:---|:---|
| `idx_movies_premiere` | `movies` | `(is_premiere)` | Speeds up homepage premiere carousel retrieval. |
| `idx_shows_lookup` | `shows` | `(movie_id, show_date)` | Accelerates showtime search when a user selects a movie and date. |
| `idx_theaters_city` | `theaters` | `(city)` | Facilitates instant cinema filtering when switching metro cities. |
| `idx_bookings_show` | `bookings` | `(show_id)` | **Critical for Seat Matrix:** Rapidly fetches all booked seats for a show. |
| `idx_bookings_user` | `bookings` | `(user_id)` | Speeds up "My Bookings" history retrieval for authenticated profiles. |

---

# 8. Critical System Design Workflows & Scenarios (Part 6)

### Scenario 1: User Authentication & JWT Lifecycle
```
[User Input: Email + Password]
               │
               ▼
   [Validation Middleware] ───(Missing Fields)───► [HTTP 400 Bad Request]
               │
          (Valid Input)
               ▼
    [Query Database by Email] ───(Not Found)────► [HTTP 401 Unauthorized]
               │
         (User Exists)
               ▼
   [Bcrypt.compareSync(pass, hash)] ──(Mismatch)─► [HTTP 401 Unauthorized]
               │
            (Match)
               ▼
     [Sign JWT with Secret] ────► Payload: { id, email, role } (7-Day TTL)
               │
               ▼
[HTTP 200 OK Response] ─────► Client stores token in localStorage
```

1. **Client Submission:** User submits credentials to `POST /api/auth/login`.
2. **Controller Lookup:** `authController.js` queries `users` by normalized email.
3. **Cryptographic Verification:** `bcrypt.compareSync` compares plaintext input with salted hash (`password_hash`).
4. **Token Generation:** Upon match, `jwt.sign()` generates a signed Bearer token incorporating claims (`id`, `email`, `role`).
5. **Authorization Propagation:** Client stores the token in `localStorage`. Subsequent requests attach it via the HTTP header: `Authorization: Bearer <TOKEN>`.
6. **Guard Middleware:** `authMiddleware.js` intercepts private routes, decodes the token with `env.JWT_SECRET`, loads `req.user`, and invokes `next()`.

---

### Scenario 2: End-to-End Movie Ticket Booking Flow
1. **Catalog Selection:** User selects *Oppenheimer* on `HomePage.jsx` and navigates to `MovieDetailPage.jsx`.
2. **City & Date Pick:** User clicks **"Book Cinema Tickets"**, navigating to `ShowtimesPage.jsx`. Client queries `GET /api/theaters/movie/:movieId/showtimes?city=Mumbai&date=2026-11-14`.
3. **Show Selection:** User selects *PVR INOX Screen 1 (10:15 AM)*, navigating to `SeatSelectionPage.jsx`.
4. **Seat Matrix Rendering:** Client invokes `GET /api/theaters/shows/:showId`. The backend retrieves screen dimensions (6 rows $\times$ 12 cols = 72 seats) and queries existing `bookings` for that `showId`. Seats present in active bookings are marked `isBooked: true`.
5. **Interactive Selection:** User selects `C4` and `C5`. `BookingContext.jsx` computes subtotal (2 $\times$ ₹280 = ₹560) + convenience fees and taxes (₹45.40) = ₹605.40.
6. **Checkout & Reservation:** User clicks **"Pay"** in `CheckoutModal.jsx`. Client posts payload to `POST /api/bookings`.
7. **Atomic Verification:** Server verifies neither `C4` nor `C5` has been committed.
8. **Commitment & Ticket Issue:** Server writes confirmed booking, generates barcode QR link, and returns HTTP 201. Client navigates to `TicketPage.jsx` displaying the M-Ticket.

---

### Scenario 3: Concurrent Booking Race Condition & Double-Booking Prevention

#### The Problem (The Race Condition)
Two users, Alice and Bob, simultaneously select the last available recliner seat `A1` for a Friday night IMAX show:
```
Time t0: Alice inspects seat layout -> A1 is Available
Time t0: Bob inspects seat layout   -> A1 is Available
Time t1: Alice submits checkout for A1
Time t1: Bob submits checkout for A1
```
In an uncoordinated system without concurrency control, both requests read `A1` as unbooked and write two separate bookings. The cinema hall is now physically overbooked.

#### How CinePass Solves This (Implemented Concurrency Control)
In `server/src/controllers/bookingController.js`:
```javascript
// Step 1: Atomic In-Flight Collision Check
const existingBookings = db.prepare(`
  SELECT seat_numbers FROM bookings
  WHERE show_id = ? AND booking_status != 'CANCELLED'
`).all(showId);

const alreadyBooked = [];
existingBookings.forEach(b => {
  const seats = JSON.parse(b.seat_numbers);
  seats.forEach(s => {
    if (seatNumbers.includes(s)) alreadyBooked.push(s);
  });
});

// Step 2: Deterministic Conflict Rejection
if (alreadyBooked.length > 0) {
  return res.status(409).json({
    success: false,
    message: `Seat collision: The following seats were just taken: ${alreadyBooked.join(', ')}.`,
    unavailableSeats: alreadyBooked,
  });
}

// Step 3: Atomic Commitment
db.prepare(`INSERT INTO bookings (...) VALUES (...)`).run(...);
```
- **Execution:** When Alice's request arrives first by a fraction of a millisecond, SQLite’s single-writer serialization commits Alice's booking.
- **Outcome:** Bob's concurrent request executes immediately after, detects `A1` in the database, and is rejected with **HTTP 409 Conflict**. Bob's client alerts him and refreshes the matrix.

#### Production Evolution (Row-Level Locking & Redis Distributed Locks)
In large distributed databases, double-booking is prevented using two advanced paradigms:
1. **Pessimistic Locking in SQL:**
   ```sql
   SELECT * FROM show_seats WHERE show_id = 101 AND seat_code = 'A1' FOR UPDATE;
   ```
   Locks the specific seat row until the transaction commits or aborts.
2. **Distributed Redis Locks:**
   Acquire a distributed lock key `lock:show:101:seat:A1` with a 10-minute TTL using Redis `SET key value NX PX 600000`.

---

### Scenario 4: Expired Seat Lock & Automated Background Release
In high-volume ticketing architectures:
1. **Seat Hold State:** When a customer enters checkout, seats enter a temporary `HELD` status with an expiration timestamp (`expires_at = NOW() + 10 minutes`).
2. **Payment Failure / Drop-off:** If the user abandons the cart or payment gateway times out, the seat must not remain permanently locked.
3. **Automated Background Cleaner:**
   - **Mechanism:** A scheduled worker (using `node-cron` or Redis Keyspace Notifications) executes periodically:
   ```javascript
   // Scheduled every 60 seconds
   cron.schedule('* * * * *', () => {
     db.prepare(`
       UPDATE show_seats 
       SET status = 'AVAILABLE', locked_by = NULL 
       WHERE status = 'HELD' AND lock_expires_at < CURRENT_TIMESTAMP
     `).run();
   });
   ```
   - **Result:** Seats automatically revert to available inventory for other customers without requiring manual database administrator intervention.

---

### Scenario 5: Admin Movie & Inventory Management
1. **Authentication:** Administrator authenticates using credentials (`admin@cinepass.com`).
2. **Privilege Verification:** `requireAdmin` middleware inspects the decoded JWT payload to ensure `role === 'admin'`.
3. **Catalog Mutation:** Administrator issues `POST /api/movies` or `PATCH /api/movies/:id`.
4. **Referential Integrity:** If an administrator deletes a movie, SQLite's `ON DELETE CASCADE` rule automatically cleans up child records in `cast_members`, `shows`, and `reviews`, preventing orphaned records.

---

# 9. Scalability, Production Evolution & Future Roadmap (Part 7)

To evolve CinePass from a single-node semester project into a hyper-scale distributed application serving millions of daily requests like BookMyShow, the following architectural upgrades would be implemented:

```mermaid
graph TD
    User["Clients (Web / iOS / Android)"]
    Cloudflare["CDN & DDoS Shield (Cloudflare)"]
    LB["Load Balancer (Nginx / AWS ALB)"]
    Gateway["API Gateway (Rate Limiting, JWT Routing)"]

    subgraph ServiceCluster["Microservices Cluster"]
        AuthSvc["Auth Service (Go / Node)"]
        CatalogSvc["Catalog Service (Node.js)"]
        BookingSvc["Booking Engine (Java / Go)"]
        PaymentSvc["Payment Service (Node.js)"]
    end

    subgraph CacheCluster["Distributed Cache & Message Bus"]
        RedisCache[("Redis (Catalog Cache & Seat Locks)")]
        Kafka["Apache Kafka (Booking Events Stream)"]
    end

    subgraph DBCluster["Distributed Database Tier"]
        MasterDB[("Primary Database (Writes)")]
        ReplicaDB1[("Read Replica 1")]
        ReplicaDB2[("Read Replica 2")]
    end

    User --> Cloudflare --> LB --> Gateway
    Gateway --> AuthSvc
    Gateway --> CatalogSvc
    Gateway --> BookingSvc
    Gateway --> PaymentSvc

    CatalogSvc <--> RedisCache
    BookingSvc <--> RedisCache
    BookingSvc --> Kafka
    Kafka --> PaymentSvc

    BookingSvc --> MasterDB
    CatalogSvc --> ReplicaDB1
    CatalogSvc --> ReplicaDB2
    MasterDB -.->|"Replication"| ReplicaDB1
    MasterDB -.->|"Replication"| ReplicaDB2
```

### 9.1 Scalability Strategies Breakdown

| Architectural Concept | Current Project Implementation | Production Scale Evolution | Technical Implementation Details |
|:---|:---|:---|:---|
| **Horizontal Scaling** | Single Node Express process. | Stateless containerized replicas across Kubernetes nodes. | Packaged in Docker containers, autoscaling based on CPU/Memory thresholds via Kubernetes HPA. |
| **In-Memory Caching** | Local in-memory data structures and client cache. | Distributed **Redis Cluster**. | Cache movie catalogs, showtimes, and city listings with 1-hour TTL. Serves 95% of read queries from RAM. |
| **Message Queues** | Synchronous HTTP request handling. | **Apache Kafka** or **RabbitMQ**. | Defer asynchronous tasks: sending booking confirmation emails, generating PDF invoices, notifying third-party multiplex APIs. |
| **Microservices Decomposition** | Modular Monolith in single codebase. | Domain-Driven Microservices. | Split into autonomous services: User Service, Movie Catalog Service, Booking & Seat Engine, Payment Service. |
| **Database Replication** | Single-file SQLite database with WAL mode. | **PostgreSQL Master-Replica Cluster**. | All `INSERT`/`UPDATE` mutations route to Primary Master; read queries load-balanced across Read Replicas. |
| **Content Delivery Network (CDN)** | Public image URLs via TMDB & BookMyShow CDN. | **AWS CloudFront / Cloudflare CDN**. | Edge-cache all static assets, production React JS/CSS bundles, and media posters close to end-users globally. |
| **Rate Limiting** | None. | **Token Bucket / Leaky Bucket** rate limiter. | Implemented via `express-rate-limit` or API Gateway to restrict requests to 100 req/min per IP to prevent bot scraping. |
| **System Observability** | Console stdout request logger. | **Prometheus + Grafana + OpenTelemetry**. | Centralized metric dashboards tracking HTTP latency percentiles ($p_{50}, p_{95}, p_{99}$), error rates, and database query durations. |

---

# 10. Limitations & Trade-Offs

1. **Single Node Database (SQLite):**
   - *Advantage:* Zero-configuration setup, lightning-fast in-memory/file queries, ACID compliant, no separate database server process required for viva demonstration.
   - *Trade-off:* Cannot scale writes horizontally across multiple servers without transitioning to client-server RDBMS (PostgreSQL/MySQL).
2. **Synchronous Seat Commitment:**
   - *Advantage:* Highly deterministic, zero orphaned locked seats, completely eliminates phantom seat holds.
   - *Trade-off:* Does not provide a visual countdown timer (e.g. 10:00 minutes) holding the seat while the user enters card credentials.
3. **Simulated Payment Gateway:**
   - *Advantage:* Demonstrates complete checkout flow and generates realistic digital M-Tickets without requiring merchant bank credentials or real debit cards during evaluation.
   - *Trade-off:* Does not process real financial currency transactions.

---

# 11. Comprehensive Viva Voce Examination Guide (30+ Q&A) (Part 9)

### Category 1: Architecture & System Design Choices
**Q1: What architectural style does CinePass use, and why was it chosen?**
> **Answer:** CinePass uses a **Three-Tier Client-Server Architecture** organized as a **Modular Monolith**. It separates the Presentation Tier (React SPA), Application Tier (Express.js REST API), and Data Tier (SQLite Relational DB). This style was chosen because it provides clear separation of concerns, high maintainability, zero network overhead between controllers and persistence, and allows independent development and scaling of frontend and backend.

**Q2: What is the difference between High-Level Design (HLD) and Low-Level Design (LLD)?**
> **Answer:** **HLD** describes the macro-level architecture of the system: external client boundaries, high-level tiers, microservice splits, database choices, communication protocols (REST/HTTP), and overarching data flows. **LLD** focuses on micro-level implementation: specific class interfaces, method signatures, database schemas, controller logic, middleware pipelines, and cryptographic algorithms.

**Q3: Why did you build a Modular Monolith instead of Microservices?**
> **Answer:** For this scale, a Modular Monolith is the industry best practice. Microservices introduce severe distributed systems overhead: network latency between services, distributed transaction management (Saga pattern / 2-Phase Commit), operational complexity (service mesh, container orchestration), and eventual consistency problems. A modular monolith enforces clean code boundaries while maintaining transactional reliability and rapid deployment.

**Q4: How does CinePass achieve Client-Server decoupling?**
> **Answer:** The React frontend and Express backend communicate purely through stateless HTTP REST APIs exchanging JSON payloads. The frontend knows nothing about the database or underlying SQL queries, and the backend has zero awareness of how the UI renders components.

---

### Category 2: Database & Data Modeling
**Q5: Why was a Relational Database selected over a NoSQL database (like MongoDB)?**
> **Answer:** Cinema ticketing inherently requires **strong ACID consistency** and complex relational joins (Theaters $\rightarrow$ Screens $\rightarrow$ Shows $\rightarrow$ Bookings). NoSQL document stores favor eventual consistency and denormalization, which risks double-booking seats during concurrent writes. A relational engine guarantees referential integrity and strict transaction isolation.

**Q6: What is Database Normalization and what normal form does your schema follow?**
> **Answer:** Normalization is the process of structuring a relational database to reduce data redundancy and eliminate anomalies (insert, update, delete). CinePass is normalized to **3rd Normal Form (3NF)**: all attributes depend exclusively on primary keys, and transitive dependencies are eliminated into separate tables (`theaters`, `screens`, `shows`, `movies`, `cast_members`).

**Q7: What database indexes exist in your project and why?**
> **Answer:** Five B-Tree indexes are implemented:
> 1. `idx_bookings_show` on `bookings(show_id)`: Speeds up seat availability checks.
> 2. `idx_shows_lookup` on `shows(movie_id, show_date)`: Accelerates showtime search.
> 3. `idx_theaters_city` on `theaters(city)`: Optimizes city-level multiplex filtering.
> 4. `idx_movies_premiere` on `movies(is_premiere)`: Accelerates homepage banner loading.
> 5. `idx_bookings_user` on `bookings(user_id)`: Accelerates user booking history lookups.

**Q8: What does SQLite's WAL (Write-Ahead Logging) mode do?**
> **Answer:** By default, SQLite locks the entire database file during writes. In **WAL mode** (`PRAGMA journal_mode = WAL;`), writes are appended to a separate write-ahead log file. This enables **concurrent readers and writers**: read transactions can execute concurrently with a write transaction without blocking.

---

### Category 3: Concurrency, Seat Locking & Booking Engine
**Q9: What is Concurrency Control and why is it critical in BookMyShow?**
> **Answer:** Concurrency control manages simultaneous execution of transactions on shared resources. In a ticketing system, it prevents race conditions where two customers attempt to book the exact same seat at the exact same moment.

**Q10: How does your code specifically prevent double-booking?**
> **Answer:** In `bookingController.js`, before writing any booking, the server performs an atomic check querying all active bookings for that `show_id`. If any requested seat matches an already booked seat, the server aborts the transaction and returns an **HTTP 409 Conflict** error with the list of conflicting seats.

**Q11: What happens if two users click 'Pay' for the same seat at the exact same millisecond?**
> **Answer:** SQLite serializes write transactions. The first request to be processed by the event loop executes its check, confirms availability, and inserts the booking record. The second request executes immediately after, detects the newly committed seat, fails the collision check, and receives an HTTP 409 Conflict response.

**Q12: How would you implement temporary 10-minute seat locking in production?**
> **Answer:** In production, I would use **Redis** with key expiration (TTL). When a user selects a seat, a distributed lock is acquired: `SET lock:show:101:seat:A1 <user_id> NX PX 600000` (10 minutes). If the user completes payment within 10 minutes, the booking is written to PostgreSQL and the lock is released. If the timer expires, Redis automatically evicts the key, releasing the seat.

**Q13: What is the purpose of the booking reference number (e.g., `CP-789234`)?**
> **Answer:** It provides a human-readable, unique, collision-resistant identifier for customers and cinema ushers. It abstracts internal database sequential IDs, preventing enumeration attacks.

---

### Category 4: Authentication, Authorization & Security
**Q14: How does JWT authentication work in this project?**
> **Answer:** When a user logs in, the server verifies their credentials and signs a JSON Web Token containing claims (`id`, `email`, `role`) using a server-side secret (`JWT_SECRET`) and a 7-day expiration. The client sends this token in the `Authorization: Bearer <token>` header. The server verifies the signature statelessly without querying the database for session data.

**Q15: Why is password hashing important and why is `bcrypt` used?**
> **Answer:** Plaintext passwords must never be stored because a database breach would expose user credentials. `bcrypt` incorporates an adaptive cryptographic algorithm with automatic salting (10 rounds in CinePass). The salt prevents dictionary and rainbow table attacks, and the work factor makes brute-force attacks computationally infeasible.

**Q16: How does the application protect against SQL Injection?**
> **Answer:** The backend uses **parameterized prepared statements** via `db.prepare('SELECT * FROM users WHERE email = ?').get(email)`. Input values are treated strictly as literal data rather than executable SQL code, preventing attackers from injecting malicious SQL commands.

**Q17: What is Role-Based Access Control (RBAC)?**
> **Answer:** RBAC restricts system access based on user roles. In CinePass, users have a `role` of either `'user'` or `'admin'`. The `requireAdmin` middleware checks `req.user.role === 'admin'` before allowing access to administrative routes.

---

### Category 5: Scalability, Caching & Production Evolution
**Q18: What is the difference between Horizontal Scaling and Vertical Scaling?**
> **Answer:** **Vertical Scaling (Scaling Up)** involves adding more resources (CPU, RAM, SSD) to an existing server. It has physical hardware limits and introduces a single point of failure. **Horizontal Scaling (Scaling Out)** involves adding more server instances behind a load balancer, providing near-infinite scaling potential and high fault tolerance.

**Q19: How would Redis be introduced to improve performance?**
> **Answer:** Redis is an in-memory key-value data store. It would be utilized in two ways:
> 1. **Read Caching:** Caching movie metadata, show schedules, and city listings.
> 2. **Distributed Seat Locking:** Holding seat states with sub-millisecond latency and automatic TTL expirations.

**Q20: What is a Content Delivery Network (CDN) and where is it used?**
> **Answer:** A CDN is a geographically distributed network of proxy servers that caches static content close to end users. In CinePass, media assets (posters, backdrops, banners) are served via CDN, drastically reducing server bandwidth and page loading latency.

**Q21: What is a Reverse Proxy and Load Balancer?**
> **Answer:** A **Reverse Proxy** (e.g., Nginx) sits in front of web servers, handling SSL termination, compression, and request routing. A **Load Balancer** distributes incoming client traffic across multiple backend server replicas using algorithms such as Round Robin or Least Connections.

**Q22: What is an API Gateway?**
> **Answer:** An API Gateway is a centralized entry point for all client requests in a microservices architecture. It handles cross-cutting concerns like rate limiting, authentication verification, request routing, metrics collection, and protocol translation.

**Q23: How would you handle a flash-sale scenario (e.g., tickets opening for a blockbuster movie)?**
> **Answer:**
> 1. Serve static movie pages via CDN.
> 2. Cache showtimes in Redis.
> 3. Use an in-memory queue or Redis distributed lock for seat selection.
> 4. Offload order processing to an asynchronous message queue (Kafka/RabbitMQ).
> 5. Implement a virtual waiting room to throttle traffic spikes.

---

### Category 6: Frontend Engineering & React Concepts
**Q24: What is the purpose of React Context API in CinePass?**
> **Answer:** React Context avoids "prop drilling" by sharing global state across the entire component tree. CinePass implements three contexts:
> - `AuthContext`: Tracks user session, token, and login/logout methods.
> - `CityContext`: Manages current selected metro city and synchronizes with `localStorage`.
> - `BookingContext`: Stores currently selected show, active seat selections, and price computations.

**Q25: Why is debouncing used in the live search bar?**
> **Answer:** Debouncing delays API execution until the user stops typing for a specified interval (250ms). Without debouncing, an API request would fire on every keystroke, overwhelming the server with unnecessary database queries.

**Q26: What is an SPA (Single Page Application) and how does client-side routing work?**
> **Answer:** An SPA loads a single HTML document and dynamically updates the DOM as the user interacts with the app, without requesting full page reloads from the server. `react-router-dom` intercepts URL changes in the browser history API and renders matching component trees instantaneously.

---

### Category 7: Fault Tolerance, Error Handling & DevOps
**Q27: How does centralized error handling work in Express?**
> **Answer:** Express provides a 4-parameter middleware `(err, req, res, next)`. When any controller encounters an error, it passes it to `next(err)`. The centralized error middleware intercepts it, logs the stack trace, and returns a sanitized JSON response with an appropriate HTTP status code, preventing the server process from crashing.

**Q28: What is the purpose of database seeding?**
> **Answer:** Seeding populates a fresh database with realistic initial data (movies, cinemas, screens, showtimes, events, demo users) so the application is immediately operational and testable upon deployment.

**Q29: What happens if the backend server goes down?**
> **Answer:** The frontend API client (`api.js`) catches the connection error and surfaces a descriptive user message (`"Server response error. Please ensure the backend server is running."`) rather than failing silently with an unhandled exception.

**Q30: How is the entry QR code generated and verified?**
> **Answer:** Upon successful booking, the server constructs a cryptographic ticket payload containing the booking reference, movie title, and timestamp, and encodes it into an ISO-standard QR code image. At the cinema gate, an usher scans the code to query the booking record and verify entry.

---

### Category 8: Advanced System Design Concepts
**Q31: What is the CAP Theorem and what does CinePass prioritize?**
> **Answer:** The CAP theorem states that a distributed data store can only guarantee two out of three: **Consistency (C)**, **Availability (A)**, and **Partition Tolerance (P)**. CinePass prioritizes **Consistency and Partition Tolerance (CP)** for the booking engine because allowing stale or inconsistent reads would cause double-booked seats.

**Q32: What is the difference between Optimistic and Pessimistic Concurrency Control?**
> **Answer:** **Pessimistic Concurrency Control** locks the resource upfront assuming conflicts will happen (e.g., `SELECT ... FOR UPDATE`), preventing anyone else from accessing it until the transaction finishes. **Optimistic Concurrency Control** assumes conflicts are rare; it allows concurrent reads and checks whether the resource changed (using version numbers or timestamps) before committing writes.

---

## 12. Conclusion & Academic Certification
This System Design Document establishes the architectural blueprint, relational schema, concurrency mechanisms, and scalability pathways for **CinePass**. The project demonstrates that core enterprise system design principles—Three-Tier Decoupling, Relational Normalization, B-Tree Indexing, Atomic Concurrency Control, and Stateless Authentication—can be effectively implemented in a production-ready, full-stack application suitable for high-scoring B.Tech evaluation.
