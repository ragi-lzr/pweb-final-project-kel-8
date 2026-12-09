
# Kantin Kejujuran

Web-Based Self-Service Canteen Management System.

## About

Kantin Kejujuran is a web-based application designed
to manage self-service canteen transactions.

The application allows buyers to browse products,
make purchases, and view transaction history.

Administrators can manage products, monitor stock,
manage orders, and view sales statistics.

## Tech Stack

### Frontend
- React
- React Router
- Tailwind CSS

### Backend
- Node.js
- ExpressJS

### Database
- PostgreSQL
- Prisma ORM

## Project Structure

```text
client/    Frontend application
server/    Backend application
docs/      Project documentation
```

## Main Features

- Product catalog
- Product and category management
- Shopping cart
- Checkout and transactions
- Inventory management
- Order management
- Purchase history
- Sales dashboard

## Getting Started

Requirements: Node.js >= 22.12, PostgreSQL.

```bash
# Backend (http://localhost:5000)
cd server
cp .env.example .env        # fill in DATABASE_URL, JWT_SECRET, SEED_PASSWORD
npm install                 # also runs `prisma generate`
npx prisma migrate dev
npx prisma db seed
npm run dev
```

```bash
# Frontend (http://localhost:5173)
cd client
npm install
npm run dev
```

Demo accounts (password = `SEED_PASSWORD`): `admin@kantin.test` (ADMIN), `budi@kantin.test`, `sari@kantin.test` (BUYER).

## Team

| Member | Responsibility |
|---|---|
| Person A | Product & Inventory Management |
| Person B | Cart & Checkout Transaction |
| Person C | Order Management & Purchase History |
| Person D | Authentication & Dashboard |

## Development

This project is developed as part of the
Web Programming Final Project.

## Status

Under Development.
