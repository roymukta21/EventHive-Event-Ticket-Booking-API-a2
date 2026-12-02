# 🎉 EventHive – Event & Ticket Booking API

A scalable, modular, production-ready backend platform for managing community events, seat-count ticket reservations, and role-based access control.

---

## 🚀 Live Deployment & Links

- **Live Deployment URL (Vercel / Render):** `https://event-hive-event-ticket-booking-api.vercel.app` 
- **GitHub Repository:** `https://github.com/roymukta21/EventHive-Event-Ticket-Booking-API-a2.git`
- **Technical Interview Video:** `https://drive.google.com/file/d/10rDSmmVH8hNOZUpHVp-Aq-vWyFAFU1Pq/view?usp=drive_link`

---

## 🛠️ Technology Stack & Architecture

- **Runtime:** Node.js (v22.x / v24.x LTS)
- **Language:** TypeScript with strict mode enabled (`strict: true`, `noImplicitAny: true`)
- **Framework:** Express.js 5.x
- **Database:** PostgreSQL (using native `pg` driver with connection pooling via `pg.Pool`)
- **Query Strategy:** Pure parameterized SQL (`$1, $2, ...`) without ORMs to prevent SQL injection vulnerabilities.
- **Authentication & Security:** JWT (`jsonwebtoken`) stateless sessions, `bcrypt` password hashing (salt rounds: 10), and role-based access control.
- **Validation:** `Zod` schemas validating body, query, and path parameters.
- **Error Handling:** Centralized 4-parameter error-handling middleware utilizing a custom `AppError` class.
- **Architecture Pattern:** Feature-based modular layered architecture:
  `route` ➔ `controller` ➔ `service` ➔ `db (repository query layer)`

---

## 📂 Project Structure

```text
eventhive-backend/
├── README.md
├── package.json
├── tsconfig.json
├── vercel.json
├── .env.example
├── api/
│   └── index.ts                 # Vercel serverless entry point
└── src/
    ├── app.ts                   # Express application setup & middleware
    ├── server.ts                # Server startup & database initialization
    ├── config/
    │   ├── db.ts                # PostgreSQL connection pool & schema creation
    │   └── env.ts               # Validated environment configuration
    ├── middleware/
    │   ├── auth.middleware.ts   # JWT authentication & role-based authorization
    │   └── error.middleware.ts  # Centralized error & 404 handler
    ├── utils/
    │   ├── AppError.ts          # Custom application error class
    │   ├── catchAsync.ts        # Async handler wrapper
    │   └── sendResponse.ts      # Standardized API response utility
    ├── types/
    │   └── index.d.ts           # Global Express Request user type extensions
    └── modules/
        ├── auth/                # Authentication module (signup, login)
        │   ├── auth.controller.ts
        │   ├── auth.route.ts
        │   ├── auth.service.ts
        │   └── auth.validation.ts
        ├── event/               # Events management module
        │   ├── event.controller.ts
        │   ├── event.route.ts
        │   ├── event.service.ts
        │   └── event.validation.ts
        └── booking/             # Ticket bookings module
            ├── booking.controller.ts
            ├── booking.route.ts
            ├── booking.service.ts
            └── booking.validation.ts
```

---

## ⚙️ Setup & Local Installation

### Prerequisites
- Node.js LTS (v22 or v24 recommended)
- PostgreSQL database (Local or Cloud instance like **NeonDB**, **Supabase**, or **Aiven**)

### Installation Steps

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/eventhive-api.git
   cd eventhive-api
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory:
   ```env
   PORT=5000
   NODE_ENV=development
   DATABASE_URL=postgresql://username:password@localhost:5432/eventhive_db
   JWT_SECRET=super_secret_jwt_key_eventhive_2026
   JWT_EXPIRES_IN=7d
   ```

4. **Build the project:**
   ```bash
   npm run build
   ```

5. **Run the server:**
   - **Development mode (hot reload):**
     ```bash
     npm run dev
     ```
   - **Production mode:**
     ```bash
     npm start
     ```
   - **Run automated test suite:**
     ```bash
     npm test
     ```

---

## 🗄️ Database Schema Design

### 1. `users` Table
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | SERIAL | PRIMARY KEY | Unique user ID |
| `name` | VARCHAR(255) | NOT NULL | User full name |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL | Account login email |
| `password` | VARCHAR(255) | NOT NULL | Hashed password (never exposed) |
| `role` | VARCHAR(20) | NOT NULL, DEFAULT 'attendee' | `'attendee'` or `'organizer'` |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Account creation time |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update timestamp |

### 2. `events` Table
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | SERIAL | PRIMARY KEY | Unique event ID |
| `title` | VARCHAR(255) | NOT NULL | Event headline |
| `description` | TEXT | NOT NULL | Event description |
| `category` | VARCHAR(100) | NOT NULL | Category (e.g., tech, music) |
| `date` | TIMESTAMPTZ | NOT NULL | Scheduled event date & time |
| `location` | VARCHAR(255) | NOT NULL | Venue location or virtual link |
| `total_seats` | INTEGER | NOT NULL, CHECK (> 0) | Maximum ticket capacity |
| `available_seats` | INTEGER | NOT NULL, CHECK (>= 0 AND <= total_seats) | Current available tickets |
| `price` | NUMERIC(10,2) | NOT NULL, CHECK (>= 0) | Price per single ticket |
| `organizer_id` | INTEGER | NOT NULL, REFERENCES users(id) ON DELETE CASCADE | Event organizer |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Event creation time |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Event update time |

### 3. `bookings` Table
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | SERIAL | PRIMARY KEY | Unique booking ID |
| `event_id` | INTEGER | NOT NULL, REFERENCES events(id) ON DELETE CASCADE | Associated event |
| `attendee_id` | INTEGER | NOT NULL, REFERENCES users(id) ON DELETE CASCADE | Booking user |
| `tickets_booked` | INTEGER | NOT NULL, CHECK (> 0) | Number of reserved seats |
| `total_price` | NUMERIC(10,2) | NOT NULL | Calculated (`tickets_booked * price`) |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'confirmed' | `'confirmed'` or `'cancelled'` |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Booking timestamp |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Update timestamp |

---

## 🌐 Complete API Endpoints Documentation

### Standard Response Format
- **Success:**
  ```json
  {
    "success": true,
    "message": "Operation description",
    "data": {}
  }
  ```
- **Error:**
  ```json
  {
    "success": false,
    "message": "Error description"
  }
  ```

---

### 1. User Registration
- **Method & Path:** `POST /api/v1/auth/signup`
- **Access:** Public
- **Request Body:**
  ```json
  {
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "password": "securePassword123",
    "role": "organizer"
  }
  ```
- **Success Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer",
      "created_at": "2026-11-15T09:00:00.000Z",
      "updated_at": "2026-11-15T09:00:00.000Z"
    }
  }
  ```

---

### 2. User Login
- **Method & Path:** `POST /api/v1/auth/login`
- **Access:** Public
- **Request Body:**
  ```json
  {
    "email": "sarah@eventhive.com",
    "password": "securePassword123"
  }
  ```
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com",
        "role": "organizer"
      }
    }
  }
  ```

---

### 3. Create Event
- **Method & Path:** `POST /api/v1/events`
- **Access:** Protected (`organizer` only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`
- **Request Body:**
  ```json
  {
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "price": 1500.00
  }
  ```
- **Success Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Event created successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  }
  ```

---

### 4. Get All Events (With Optional Search)
- **Method & Path:** `GET /api/v1/events` (or `GET /api/v1/events?search=TypeScript`)
- **Access:** Public
- **Query Parameter:** `search` (case-insensitive partial match on `title` or `description`)
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Events retrieved successfully",
    "data": [
      {
        "id": 1,
        "title": "TypeScript Advanced Architecture",
        "description": "Deep dive into enterprise TS patterns and modular design.",
        "category": "tech",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub",
        "total_seats": 50,
        "available_seats": 50,
        "price": "1500.00",
        "organizer_id": 1,
        "created_at": "2026-11-15T10:30:00.000Z",
        "updated_at": "2026-11-15T10:30:00.000Z"
      }
    ]
  }
  ```

---

### 5. Get Single Event by ID
- **Method & Path:** `GET /api/v1/events/:id`
- **Access:** Public
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Event retrieved successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "organizer": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com"
      },
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  }
  ```

---

### 6. Update Event
- **Method & Path:** `PATCH /api/v1/events/:id`
- **Access:** Protected (`organizer` owner only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:**
  ```json
  {
    "title": "TypeScript Masterclass",
    "total_seats": 60
  }
  ```
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Event updated successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Masterclass",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 60,
      "available_seats": 60,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T11:00:00.000Z"
    }
  }
  ```

---

### 7. Delete Event
- **Method & Path:** `DELETE /api/v1/events/:id`
- **Access:** Protected (`organizer` owner only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`
- **Business Rule:** Prohibits deletion if any confirmed bookings exist (`400 Bad Request`).
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Event deleted successfully",
    "data": null
  }
  ```

---

### 8. Book Event Tickets
- **Method & Path:** `POST /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer` booking other events)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:**
  ```json
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```
- **Success Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Tickets booked successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z",
      "updated_at": "2026-11-15T11:15:00.000Z"
    }
  }
  ```

---

### 9. Get User Bookings
- **Method & Path:** `GET /api/v1/bookings`
- **Access:** Protected (Authenticated user; returns only own bookings)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Bookings retrieved successfully",
    "data": [
      {
        "id": 1,
        "event": {
          "id": 1,
          "title": "TypeScript Masterclass",
          "date": "2026-12-10T10:00:00.000Z",
          "location": "Dhaka Tech Hub"
        },
        "tickets_booked": 2,
        "total_price": "3000.00",
        "status": "confirmed",
        "created_at": "2026-11-15T11:15:00.000Z"
      }
    ]
  }
  ```

---

### 10. Cancel Booking
- **Method & Path:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (Booking owner only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`
- **Business Rule:** Restores `tickets_booked` back to event's `available_seats`. Rejects if already cancelled (`409 Conflict`) or if event date has passed (`400 Bad Request`).
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Booking cancelled successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "cancelled",
      "created_at": "2026-11-15T11:15:00.000Z",
      "updated_at": "2026-11-15T12:00:00.000Z"
    }
  }
  ```

---

## 🎤 Technical Interview Questions & Answers

### Question 1: JWT Authentication Flow
> **How do JSON Web Tokens work for stateless authentication, and how do you securely verify them in Express middleware?**

**Answer:**
JSON Web Tokens (JWT) enable stateless authentication by encoding user claims (`id`, `role`) within a digitally signed, URL-safe compact token consisting of three parts: Header, Payload, and Signature (`header.payload.signature`).
1. **Stateless Nature:** When a user logs in with valid credentials, the backend generates and signs a JWT with a secret key (`JWT_SECRET`) and returns it to the client. The server does not need to store session records in memory or a database; the token itself is cryptographic proof of authentication.
2. **Verification in Express Middleware:**
   - In `auth.middleware.ts`, incoming requests are inspected for the `Authorization` header (`Authorization: Bearer <token>` or `Authorization: <token>`).
   - The token is verified using `jwt.verify(token, secret)`. This checks the digital signature and validates expiration (`exp`).
   - If valid, the decoded payload (`req.user = decoded`) is attached to the Express `Request` object for downstream route handlers. If missing or invalid, an `AppError('Unauthorized', 401)` is thrown.

---

### Question 3: SQL Injection & Parameterized Queries
> **How does SQL injection happen in raw SQL queries, and how do parameterized queries (`$1, $2`) in `pg` prevent it?**

**Answer:**
SQL Injection occurs when untrusted user input is directly concatenated or interpolated into a raw SQL query string (e.g., `SELECT * FROM users WHERE email = '` + email + `'`). An attacker can supply malicious input (such as `' OR '1'='1`) to alter query logic, bypass authentication, or drop tables.
1. **How Parameterized Queries Work:**
   Using the native `pg` driver, queries are passed as prepared statements with place-markers (`$1, $2, ...`) and a separate parameters array:
   ```typescript
   pool.query('SELECT * FROM users WHERE email = $1', [email]);
   ```
2. **Prevention Mechanism:**
   The PostgreSQL database engine compiles and parses the SQL statement's syntax tree **before** binding user input. The input values in `$1` and `$2` are strictly treated as literal data, never as executable SQL commands. Even if user input contains quotes, semicolons, or SQL keywords, the database parser will never execute them, completely neutralizing SQL injection risks.

---

## ☁️ Deployment Guide (Vercel)

1. Push your repository to GitHub.
2. Open [Vercel Dashboard](https://vercel.com/) and click **Add New Project**.
3. Import your GitHub repository.
4. Set the root directory to `./eventhive-backend` (or `./` if at root).
5. Add the Environment Variables:
   - `DATABASE_URL`: Your PostgreSQL connection string (Neon / Supabase / Aiven).
   - `JWT_SECRET`: A secure random secret string.
   - `JWT_EXPIRES_IN`: `7d`
   - `NODE_ENV`: `production`
6. Click **Deploy**. Vercel will build the serverless functions and provide your live production URL.

---

## 📄 License
ISC © 2026 EventHive
