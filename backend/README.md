# MedTrack PDMS Backend - Authentication Module

Express.js backend with JWT authentication for the MedTrack Patient Data Management System.

## Features

✅ User login with JWT access & refresh tokens  
✅ Token refresh endpoint  
✅ Secure logout (token revocation)  
✅ Password hashing with bcrypt  
✅ Role-based access control (admin, clinician, data_manager, patient)  
✅ Audit logging for all auth events  
✅ PostgreSQL (Neon) database integration  
✅ Input validation  
✅ CORS support  

## Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and update with your Neon database credentials:

```bash
cp .env.example .env
```

Edit `.env`:
```env
DATABASE_URL=postgresql://username:password@your-neon-host.neon.tech/dbname?sslmode=require
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this
```

### 3. Create Database Tables

Run the SQL script in your Neon dashboard or using psql:

```bash
psql $DATABASE_URL -f src/scripts/createTables.sql
```

Or manually execute the SQL from `src/scripts/createTables.sql` in Neon console.

### 4. Seed Test Users

```bash
npm run seed
```

This creates 3 test users:
- **Admin**: `admin@medtrack.health` / `Admin123!`
- **Clinician**: `clinician@medtrack.health` / `Clinician123!`
- **Data Manager**: `datamanager@medtrack.health` / `DataMgr123!`

### 5. Start Server

Development mode:
```bash
npm run dev
```

Production mode:
```bash
npm start
```

Server runs on `http://localhost:3000`

## API Endpoints

### Authentication

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@medtrack.health",
  "password": "Admin123!"
}

Response:
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "email": "admin@medtrack.health",
    "firstName": "Admin",
    "lastName": "User",
    "role": "admin"
  }
}
```

#### Refresh Token
```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}

Response:
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

#### Logout
```http
POST /api/auth/logout
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}

Response:
{
  "message": "Logged out successfully"
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer {accessToken}

Response:
{
  "id": "uuid",
  "email": "admin@medtrack.health",
  "firstName": "Admin",
  "lastName": "User",
  "role": "admin",
  "avatar": null,
  "createdAt": "2024-12-15T10:00:00Z",
  "lastLogin": "2024-12-15T12:30:00Z"
}
```

## Security Features

- **Password Hashing**: bcrypt with salt rounds
- **JWT Tokens**: Separate access (15min) and refresh (7 days) tokens
- **Token Revocation**: Refresh tokens stored in DB and can be revoked
- **Audit Logging**: All auth events logged with user, action, timestamp, IP
- **Input Validation**: express-validator for request validation
- **CORS**: Configurable allowed origins

## Database Schema

### users
- `id` (UUID, PK)
- `email` (VARCHAR, UNIQUE)
- `password_hash` (VARCHAR)
- `first_name`, `last_name` (VARCHAR)
- `role` (ENUM: admin, clinician, data_manager, patient)
- `avatar_url`, `is_active`, timestamps

### refresh_tokens
- `id` (UUID, PK)
- `user_id` (FK → users)
- `token` (TEXT, UNIQUE)
- `expires_at`, `revoked`, timestamps

### audit_logs
- `id` (UUID, PK)
- `user_id` (FK → users)
- `action`, `entity_type`, `entity_id`
- `description`, `old_value`, `new_value` (JSONB)
- `ip_address`, `timestamp`

## Testing with cURL

```bash
# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@medtrack.health","password":"Admin123!"}'

# Get current user
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Refresh token
curl -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"YOUR_REFRESH_TOKEN"}'

# Logout
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"YOUR_REFRESH_TOKEN"}'
```

## Next Steps

Ready to add more modules:
- Patient management
- Encounters
- Lab results
- Consents
- File uploads
- Admin dashboard

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL (Neon)
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcryptjs
- **Validation**: express-validator
- **Environment**: dotenv
