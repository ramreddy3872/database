# AWS RDS Full Stack Management Application

A production-ready full-stack resource, user, product, and order management application built with **React + Vite**, **Node.js + Express.js**, and **AWS RDS MySQL (`rds_app`)**.

---

## Architecture & Tech Stack

- **Frontend:** React 18, Vite, React Router v7, Axios, Lucide Icons, Responsive CSS3 Grid/Flexbox, SVG Analytics Charts
- **Backend:** Node.js, Express.js REST API, `mysql2` (connection pool + transactions), `bcrypt` password hashing, `jsonwebtoken` (JWT), `dotenv`, `cors`
- **Database:** AWS RDS MySQL (`rds_app`) with `users`, `products`, and `orders` tables, primary keys, foreign keys, unique constraints, and timestamps

---

## Project Structure

```text
aws-rds-management-app/
├── .gitignore
├── .vscode/
│   ├── extensions.json
│   └── settings.json
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── database/
│   │   ├── schema.sql
│   │   └── seed.sql
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── scripts/initDb.js
│   │   └── utils/validators.js
│   └── tests/api.test.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/client.js
        ├── components/
        ├── context/AuthContext.jsx
        ├── pages/
        ├── App.jsx
        ├── index.css
        └── main.jsx
```

---

## 1. AWS RDS MySQL Setup

1. Open **AWS Console → RDS → Create database**.
2. Choose **MySQL** (8.0+), set a master username (e.g., `admin`) and password.
3. Under **Connectivity**:
   - Enable **Public access** if connecting from your local development machine.
   - Edit the attached **VPC Security Group** inbound rules to allow **MySQL/Aurora (TCP port 3306)** from your local IP address (`My IP`).
4. Copy the RDS **Endpoint** (e.g., `rds-app-db.xxxxxx.us-east-1.rds.amazonaws.com`).

---

## 2. Installation Commands

From the project root (`aws-rds-management-app`):

```bash
# 1. Install backend dependencies
cd backend
npm install

# 2. Install frontend dependencies
cd ../frontend
npm install
```

---

## 3. Environment Configuration

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and fill in your AWS RDS credentials:

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173

DB_HOST=your-rds-instance-endpoint.us-east-1.rds.amazonaws.com
DB_USER=admin
DB_PASSWORD=your_rds_master_password
DB_NAME=rds_app
DB_PORT=3306
DB_SSL=true

JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
```

> **Security Note:** Database credentials live strictly inside `backend/.env` (ignored by `.gitignore`) and are never exposed to the React frontend.

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

```bash
cd frontend
cp .env.example .env
```

Default value:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## 4. Initialize Database Schema & Seed Data

Run the automated database initializer (creates `rds_app`, all tables, indexes, foreign keys, and seeds sample users, products, and orders with real `bcrypt` password hashes):

```bash
cd backend
npm run db:init
```

Alternatively, you can execute `backend/database/schema.sql` directly in MySQL Workbench or the MySQL CLI.

### Default Seeded Admin Credentials

- **Email:** `admin@cloudops.io`
- **Password:** `Admin@123`

*(You can also create new accounts via the `/register` page.)*

---

## 5. VS Code Setup Instructions

1. Open **Visual Studio Code**.
2. Click **File → Open Folder...** and select `aws-rds-management-app`.
3. Install the recommended extensions prompted by `.vscode/extensions.json` (ESLint, Prettier, MySQL Client, REST Client).
4. Open the integrated terminal (**Ctrl + \`**) and click the **Split Terminal** icon (or `+`) to create two terminals:
   - **Terminal 1 (Backend)**
   - **Terminal 2 (Frontend)**

---

## 6. Running Frontend & Backend in Separate Terminals

### Terminal 1 — Backend API (`http://localhost:5000`)

```bash
cd backend
npm run dev
```

Verify health endpoint: `GET http://localhost:5000/api/health`

### Terminal 2 — Frontend Dashboard (`http://localhost:5173`)

```bash
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 7. REST API Endpoints

### Health
- `GET /api/health` — Verifies Express server and live AWS RDS MySQL pool connectivity

### Authentication
- `POST /api/auth/register` — Register a new user (`bcrypt` hashed password + JWT)
- `POST /api/auth/login` — Authenticate user and issue JWT
- `GET /api/auth/me` — Get current authenticated user profile *(Protected)*

### Users *(Protected — JWT required)*
- `GET /api/users` — List users with `?search=`, `?role=`, `?status=` filters
- `GET /api/users/:id` — Get single user by ID
- `POST /api/users` — Create user *(Admin / Manager)*
- `PUT /api/users/:id` — Update user *(Admin / Manager)*
- `DELETE /api/users/:id` — Delete user *(Admin / Manager)*

### Products *(Protected — JWT required)*
- `GET /api/products` — List products with `?search=`, `?category=`, `?stock=`, `?status=` filters
- `POST /api/products` — Create product
- `PUT /api/products/:id` — Update product
- `DELETE /api/products/:id` — Delete product *(Admin / Manager)*

### Orders *(Protected — JWT required)*
- `GET /api/orders` — List orders joined with customer & product info (`?search=`, `?status=`)
- `POST /api/orders` — Transactional order creation (verifies stock, deducts inventory, computes total server-side)
- `PATCH /api/orders/:id/status` — Update order fulfillment status

### Dashboard *(Protected — JWT required)*
- `GET /api/dashboard/stats` — Real-time KPI totals, category revenue breakdown, order status distribution, and recent orders

---

## 8. Running Automated Checks

```bash
# Backend unit & HTTP route tests
cd backend
npm test

# Frontend production bundle check
cd ../frontend
npm run build
```
