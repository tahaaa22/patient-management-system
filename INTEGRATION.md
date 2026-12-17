# MedTrack PDMS - Backend + Frontend Integration

## What's Changed

The frontend is now fully integrated with the backend API:

### ✅ API Integration Complete

1. **API Client (`src/lib/api.ts`)**
   - Axios-based HTTP client
   - Automatic JWT token handling
   - Token refresh on 403 errors
   - Typed API functions for all endpoints

2. **Authentication**
   - Real login/logout via backend
   - JWT access & refresh tokens
   - Secure token storage
   - Auto-redirect on auth failure

3. **React Query Hooks (`src/hooks/use-api.ts`)**
   - `useDashboardStats()` - Dashboard metrics
   - `usePatients()` - Patient list with pagination
   - `usePatient(id)` - Single patient details
   - `usePatientEncounters(id)` - Patient encounters
   - `usePatientLabResults(id)` - Lab results
   - `usePatientConsents(id)` - Consent records
   - `useAuditLogs()` - Audit trail
   - Mutations for create/update operations

4. **Updated Pages**
   - ✅ DashboardPage - Real stats from backend
   - ✅ PatientsPage - Paginated patient list
   - ✅ PatientProfilePage - Real patient data
   - ✅ LoginPage - Backend authentication
   - ✅ All pages show loading states

### 🔧 Environment Configuration

**Frontend (.env):**
\`\`\`
VITE_API_URL=http://localhost:3000
\`\`\`

**Backend (backend/.env):**
```env
PORT=3000
DATABASE_URL=postgresql://username:password@your-postgres-host/dbname?sslmode=require
JWT_SECRET=your-super-secret-jwt-key-change-this
CORS_ORIGIN=http://localhost:8080
```

### 🚀 How to Run

**Option 1: PowerShell Script (Windows)**
\`\`\`powershell
./start.ps1
\`\`\`

**Option 2: Manual Start**
\`\`\`bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
npm run dev
\`\`\`

**Access:**
- Frontend: http://localhost:8080
- Backend: http://localhost:3000
- API Docs: http://localhost:3000/api/docs

### 🔐 Test Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@medtrack.health | Admin123! |
| Clinician | clinician@medtrack.health | Clinician123! |
| Data Manager | datamanager@medtrack.health | DataMgr123! |

### 📦 New Dependencies

\`\`\`bash
npm install axios  # HTTP client
\`\`\`

### 🎯 Features Working

- ✅ Login/Logout with real authentication
- ✅ Dashboard with real metrics
- ✅ Patient list with search & pagination
- ✅ Patient profile with encounters/labs/consents
- ✅ Loading states and skeletons
- ✅ Error handling
- ✅ Auto token refresh
- ✅ Protected routes

### 📝 Mock Data Status

Mock data (`src/data/mockData.ts`) is **no longer used** in the updated pages. The app now fetches real data from the backend API.

Pages still using mock data (can be updated later):
- EncountersPage
- LabResultsPage
- ConsentsPage
- AuditLogPage
- QMSPage
- ReportsPage
- SettingsPage

### 🔄 Next Steps

1. **Start the servers** using `./start.ps1` or manually
2. **Login** with test credentials
3. **Create test data** via API or Swagger UI
4. **Test features** - patients, encounters, labs
5. **Update remaining pages** to use API hooks

### ⚡ Quick Test

\`\`\`bash
# Start backend
cd backend
npm run dev

# In another terminal, start frontend
npm run dev

# Open http://localhost:8080
# Login with: admin@medtrack.health / Admin123!
\`\`\`

The dashboard and patients page will now show real data from your PostgreSQL database!
