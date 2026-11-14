# CinePass: Enterprise Entertainment & Cinema Ticket Booking Platform

> **An independently architected, production-grade full-stack recreation of the BookMyShow entertainment ticketing experience.**

Built from the ground up featuring an ultra-responsive React 18 frontend, modular Express.js RESTful backend, transactional SQLite relational database, live cinema seat matrix, atomic conflict-free reservations, and instant digital M-Tickets with QR codes.

---

## 📑 Table of Contents
- [1. Architectural Overview](#1-architectural-overview)
- [2. Tech Stack](#2-tech-stack)
- [3. Key Features & Workflows](#3-key-features--workflows)
- [4. Project Structure](#4-project-structure)
- [5. Database Schema & Data Models](#5-database-schema--data-models)
- [6. RESTful API Documentation](#6-restful-api-documentation)
- [7. Installation & Setup Guide](#7-installation--setup-guide)
- [8. Running the Application](#8-running-the-application)
- [9. Testing & Verification](#9-testing--verification)
- [10. Attribution & Licensing](#10-attribution--licensing)

---

## 1. Architectural Overview

CinePass addresses the architectural gaps of client-only clone applications by decoupling presentation, business logic, and transactional persistence:

```
┌─────────────────────────────────────────────────────────────┐
│                    Client (React + Vite)                    │
│  - Hero Carousels & Dynamic Movie Sliders                   │
│  - Real-time City Switcher (Mumbai, NCR, BLR, HYD, etc.)     │
│  - Live Search with Auto-Suggest Dropdown                   │
│  - Interactive Cinema Hall Seat Layout (VIP, Prem, Classic) │
│  - Simulated Razorpay / UPI Digital Checkout                │
│  - Digital E-Ticket & QR Code Entry Pass                    │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTP / REST API (JWT Bearer)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│               Backend Server (Node.js + Express)            │
│  - Layered Architecture: Routers -> Middleware -> Controller│
│  - JWT Authentication & Bcrypt Password Hashing             │
│  - Atomic Transactional Seat Reservation (Locking)          │
│  - Centralized Error Handling & Request Validation          │
└──────────────────────────────┬──────────────────────────────┘
                               │ Prepared Statements (WAL Mode)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│             Relational Database (Node 22 SQLite)            │
│  - Users, Movies, Cast Members, Theaters, Screens           │
│  - Shows, Bookings, Events & Verified Reviews               │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Tech Stack

### Frontend (`client/`)
- **Framework**: React 18 (Vite build engine)
- **Routing**: `react-router-dom` v6
- **Styling**: Tailwind CSS v3 with custom BookMyShow color palette
- **Icons**: Lucide React
- **State Management**: React Context API (`AuthContext`, `CityContext`, `BookingContext`)
- **HTTP Client**: Centralized Fetch client with automatic JWT token attachment

### Backend (`server/`)
- **Runtime**: Node.js v22 (ES Modules)
- **Framework**: Express.js
- **Database**: Native `node:sqlite` (`DatabaseSync` with Write-Ahead Logging & Foreign Keys)
- **Authentication**: JSON Web Tokens (`jsonwebtoken`) & `bcryptjs`
- **Security & Utilities**: CORS, dotenv, centralized error handler

---

## 3. Key Features & Workflows

### 🎥 Cinema & Entertainment Catalog
- **Hero Carousel Banner**: Top blockbuster spotlights with background video/backdrop vignette, synopsis, runtime, ratings, and instant "Book Tickets" CTA.
- **Iconic Entertainment Cards**: Horizontal carousel of curated entertainment tiles (Workshops, Comedy Shows, Music Gigs, Theatre Plays, Kids Zone, Adventure).
- **Recommended Movies Slider**: High-res poster grid with real TMDB ratings, audio languages, and genre tags.
- **Premieres Section**: Dark-themed RuPay promotional banner with exclusive Friday film releases.

### 📍 Multi-City & Live Search
- **Metro City Switcher**: Instant switching between Mumbai, Delhi-NCR, Bengaluru, Hyderabad, Chennai, Kolkata, and Pune.
- **Live Search**: Debounced auto-suggest search bar querying movie titles, overviews, and genres in real-time.

### 🎟️ Theatrical Booking Engine
- **Movie Details Page**: High-resolution backdrop hero, synopsis, applicable credit card offers (Visa / RuPay / Film Pass), cast & crew slider with headshots, user reviews, and similar recommendations.
- **Rent & Buy Digital Streams**: Instant in-app streaming purchase modal (Rent for 48h @ ₹149 or Buy digital 4K copy @ ₹599).
- **Showtime & Cinema Picker**: Date navigation ribbon (Today, Tomorrow, Weekend), multiplex listings (PVR, INOX, Cinépolis, Miraj), sound format badges (Dolby Atmos, IMAX 3D, 4DX), and ticket price brackets.
- **Interactive Cinema Hall Seat Matrix**:
  - Realistic curved screen orientation indicator (*"All eyes this way please"*).
  - Categorized seating tiers: **VIP / Recliner** (₹450), **Platinum / Premium** (₹280), and **Classic** (₹190).
  - Real-time seat statuses: Available, Selected, and Sold.
  - Double-booking prevention enforced via atomic backend conflict checks.
- **Simulated Payment Gateway**: Card, UPI QR, or Netbanking checkout with calculated convenience fees and GST breakdown.
- **Digital M-Ticket**: Printable ticket pass with high-resolution entry QR code, booking reference number, seat assignments, and venue address.

---

## 4. Project Structure

```
SystemDesign/
├── client/                     # Frontend React application
│   ├── src/
│   │   ├── components/
│   │   │   ├── booking/        # ShowtimePicker, SeatMatrix, CheckoutModal
│   │   │   ├── common/         # Navbar, Footer, CityModal, AuthModal, Loader
│   │   │   ├── home/           # HeroBannerSlider, EntertainmentCards, MovieSlider
│   │   │   └── movie/          # MovieHero, CastSlider, OffersSection, RentBuyModal
│   │   ├── context/            # AuthContext, CityContext, BookingContext
│   │   ├── layouts/            # MainLayout
│   │   ├── pages/              # Home, MovieDetail, Showtimes, SeatSelection, Ticket, Plays, MyBookings, 404
│   │   ├── services/           # Centralized API service layer
│   │   ├── styles/             # Tailwind CSS & animations
│   │   ├── App.jsx             # Main Router configuration
│   │   └── main.jsx            # React root entry
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── server/                     # Backend Express REST API
│   ├── src/
│   │   ├── config/             # Database initialization (SQLite) & env config
│   │   ├── controllers/        # Auth, Movie, Theater, Booking, Event, Review
│   │   ├── middleware/         # JWT requireAuth, optionalAuth, ErrorHandlers
│   │   ├── routes/             # Express API sub-routers
│   │   ├── services/           # Seed service & business logic
│   │   ├── scripts/            # Database seed and test runners
│   │   ├── app.js              # Express app setup
│   │   └── server.js           # Server bootstrap & port listener
│   ├── .env.example
│   └── package.json
│
├── package.json                # Monorepo root orchestration
├── .gitignore
└── README.md
```

---

## 5. Database Schema & Data Models

The system runs on SQLite with Foreign Key constraints and WAL mode enabled:

| Table | Primary Key | Key Columns | Relationships |
|---|---|---|---|
| `users` | `id` (TEXT) | `name`, `email` (UNIQUE), `password_hash`, `role`, `phone` | Has many `bookings`, `reviews` |
| `movies` | `id` (TEXT) | `title`, `overview`, `poster_path`, `backdrop_path`, `runtime`, `vote_average`, `genres`, `is_premiere` | Has many `cast_members`, `shows`, `reviews` |
| `cast_members` | `id` (TEXT) | `movie_id`, `original_name`, `character`, `profile_path`, `order_index` | Belongs to `movies` |
| `theaters` | `id` (TEXT) | `name`, `city`, `address`, `screens_count` | Has many `screens`, `shows` |
| `screens` | `id` (TEXT) | `theater_id`, `name`, `total_seats`, `rows_count`, `cols_count` | Belongs to `theaters` |
| `shows` | `id` (TEXT) | `movie_id`, `theater_id`, `screen_id`, `show_date`, `show_time`, `format`, `price_vip`, `price_premium`, `price_classic` | Links `movies`, `theaters`, `screens` |
| `bookings` | `id` (TEXT) | `booking_reference` (UNIQUE), `user_id`, `show_id`, `seat_numbers`, `total_amount`, `qr_code`, `booking_status` | Belongs to `shows`, `users` |
| `events` | `id` (TEXT) | `title`, `category`, `description`, `image_url`, `event_date`, `venue`, `city`, `price` | Standalone entertainment events |
| `reviews` | `id` (TEXT) | `movie_id`, `user_name`, `rating`, `comment` | Belongs to `movies` |

---

## 6. RESTful API Documentation

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Create account (`name`, `email`, `password`, `phone`)
- `POST /api/auth/login` - Authenticate (`email`, `password`)
- `POST /api/auth/demo-login` - Instant 1-click test user authentication
- `GET /api/auth/me` - Retrieve current session profile *(Bearer Token)*

### Movies (`/api/movies`)
- `GET /api/movies` - List movies with query filters: `category` (recommended / premiere / upcoming), `search` (keyword)
- `GET /api/movies/hero-banners` - Fetch top featured movies for hero slider
- `GET /api/movies/:id` - Complete movie metadata, genres, runtime, cast, reviews
- `GET /api/movies/:id/cast` - Ordered cast & crew headshots and characters
- `GET /api/movies/:id/similar` - Related movies by genre

### Theaters & Shows (`/api/theaters`)
- `GET /api/theaters/cities` - List unique cities with active cinema operations
- `GET /api/theaters?city=Mumbai` - List cinemas in a selected city
- `GET /api/theaters/movie/:movieId/showtimes?city=Mumbai&date=YYYY-MM-DD` - Theaters showing a movie with available time slots and formats
- `GET /api/theaters/shows/:showId` - Hall seat layout matrix, tiered pricing, and reserved seat codes

### Bookings (`/api/bookings`)
- `POST /api/bookings` - Create booking with atomic seat reservation
  - *Payload*: `{ "showId": "shw-1", "seatNumbers": ["A1", "A2"], "userEmail": "user@example.com" }`
  - *Response*: Returns booking reference, calculated subtotal, convenience fee, total, and QR code URL.
- `GET /api/bookings/:ref` - Retrieve confirmed ticket by reference code (e.g. `CP-789234`)
- `GET /api/bookings/my-bookings` - Retrieve booking history for authenticated user *(Bearer Token)*
- `PATCH /api/bookings/:id/cancel` - Cancel booking and release seats back to hall inventory

### Events & Plays (`/api/events`)
- `GET /api/events` - Filter live events by category (`Theatre & Plays`, `Comedy`, `Music`, `Workshops`)
- `GET /api/events/:id` - Detailed event information

---

## 7. Installation & Setup Guide

### Prerequisites
- **Node.js**: v18.0.0 or higher (v22.x recommended)
- **NPM**: v9.0.0 or higher

### Step 1: Install Dependencies
Run the install command from the root directory:

```bash
# Install server dependencies
npm install --prefix server

# Install client dependencies
npm install --prefix client
```

### Step 2: Environment Configuration
The repository includes pre-configured `.env` files for both frontend and backend. You can verify or customize them:

**`server/.env`**:
```env
PORT=5001
JWT_SECRET=cinepass_super_secret_jwt_key_2026_production
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DB_PATH=./data/cinepass.db
```

**`client/.env`**:
```env
VITE_API_BASE_URL=/api
```

### Step 3: Database Initialization & Seeding
The backend automatically initializes tables and seeds test movies, cinemas, showtimes, and events upon first boot. You can also run the seed script directly:

```bash
node server/src/scripts/seed.js
```

---

## 8. Running the Application

### Option A: Run Both Frontend & Backend Concurrently
From the project root:

```bash
# Terminal 1: Start Backend Server (runs on http://localhost:5001)
npm run server

# Terminal 2: Start Frontend Client (runs on http://localhost:5173)
npm run client
```

### Option B: Build & Preview Production Bundle
```bash
# Build optimized production assets
npm run build --prefix client

# Preview production build
npm run preview --prefix client
```

Once running:
- **Client App**: Open [http://localhost:5173](http://localhost:5173) in your browser.
- **Backend API**: Accessible at [http://localhost:5001/api/health](http://localhost:5001/api/health).

---

## 9. Testing & Verification

Run the automated in-memory controller and database test suite:

```bash
node server/src/scripts/testControllers.js
```

### Test Suite Coverage:
- ✓ **Movie Controller**: Catalog retrieval, category filtering, and movie details.
- ✓ **Theater Controller**: City listing, showtimes lookup, and seat matrix generation.
- ✓ **Booking Controller**: Dynamic price computation, seat reservation, and booking confirmation.
- ✓ **Double-Booking Prevention**: Verifies that booking already-reserved seats returns HTTP 409 Conflict.
- ✓ **Authentication Controller**: JWT generation, user registration, and 1-click demo login.
- ✓ **Events Controller**: Multi-category live event query verification.

---

## 10. Attribution & Licensing

This project is an independent architectural recreation developed from scratch for software engineering, system design, and educational purposes.

- **Inspiration**: Visual and functional reference derived from public entertainment ticketing platforms including BookMyShow and the open-source reference project `fahad-011/BookMyShow-clone`.
- **Implementation**: 100% of the source code (backend controllers, database schema, transactional seat logic, and React components) has been independently authored without copying or forking proprietary source files.
- **Artwork & Media**: Posters, backdrops, and promotional banners are delivered via TMDB (The Movie Database) and BookMyShow public CDN links for demonstration purposes.

Distributed under the **MIT License**.
