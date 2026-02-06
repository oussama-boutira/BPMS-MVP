# BPMS - Business Process Management System

A modern SaaS platform for modeling, executing, and optimizing business workflows.

## Tech Stack

- **Frontend**: React 18 + Vite, Zustand, React Router, React Hook Form
- **Backend**: Node.js + Express.js
- **Database**: PostgreSQL (Supabase or any PostgreSQL)
- **Styling**: Custom CSS with Dark Theme

## Project Structure

```
BPMS-MVP/
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API client
│   │   ├── store/          # Zustand stores
│   │   └── App.jsx         # Main app with routing
│   └── Dockerfile
├── server/                 # Node.js Backend
│   ├── src/
│   │   ├── config/         # Database config
│   │   ├── middleware/     # Auth, error handling
│   │   ├── routes/         # API routes
│   │   └── services/       # Business logic
│   ├── migrations/         # SQL migrations
│   └── Dockerfile
└── docker-compose.yml
```

## Getting Started

### Prerequisites

- Node.js 18+
- Supabase account

### 1. Setup Supabase

1. Create a new Supabase project
2. Run the migration script in `server/migrations/001_initial_schema.sql`
3. Copy your project URL and keys

### 2. Configure Environment

```bash
# server/.env
cp server/.env.example server/.env
# Fill in your Supabase credentials and JWT secret
```

### 3. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 4. Run Development Servers

```bash
# Terminal 1 - Backend
cd server
npm run dev

# Terminal 2 - Frontend
cd client
npm run dev
```

### 5. Open Application

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000

## Features

- ✅ User Authentication (JWT)
- ✅ Multi-tenant Organizations
- ✅ Role-based Access Control
- ✅ Dynamic Workflow Builder
- ✅ Rules Engine with Conditions
- ✅ Process Instance Execution
- ✅ Activity History & Audit Trail
- ✅ Notifications System
- ✅ Dashboard & Analytics

## API Documentation

See the full API endpoints in the implementation plan.

## License

MIT
