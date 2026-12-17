# MedTrack PDMS: Patient Data Management System  
A full-stack, secure, role-based Patient Data Management System for healthcare organizations.

---

##  Overview

**MedTrack PDMS** is a modern web-based Patient Data Management System designed to securely store, manage, and visualize patient medical records.  
It simulates real-life hospital workflows and includes:

- Patient registration & demographics  
- Clinical encounters  
- Lab results  
- Document & consent management  
- Data quality/QMS workflows  
- Audit logging & version history  
- Patient portal  
- Reporting & data exports  
- Full role-based access control (RBAC)

This project is suitable for **coursework, academic demonstrations, and biomedical engineering projects**, while following modern industry standards.

---

##  Tech Stack

### **Frontend**
- React + Vite  
- TypeScript  
- TailwindCSS  
- React Router  
- Zustand / React Query  

### **Backend**
- Node.js (TypeScript)  
- Express  
- Prisma ORM  
- PostgreSQL  
- JWT Authentication  
- Helmet + Rate limiting  
- File uploads support  

### **DevOps / Deployment**
- Docker & Docker Compose  
- GitHub Actions CI  
- Optional Nginx reverse proxy  

---

##  Core Features

###  Authentication & Authorization
- Login / Logout  
- Refresh tokens  
- Secure password hashing  
- RBAC roles:  
  `admin`, `clinician`, `data_manager`, `patient`

###  Patient Management
- Create, update, and view patient profiles  
- National ID, contact info, demographics  
- Search & advanced filters  

###  Clinical Encounters
- Add encounters with:  
  - Vitals  
  - Diagnosis  
  - Notes (rich text)  
  - Medication  
  - File attachments  

###  Lab Results
- Add manually or upload CSV  
- Critical result detection  
- Auto-notifications  

###  Consent Management
- Upload signed consent PDFs  
- Track scope, expiry, and signer  

### Audit Logs
- Immutable log of every PHI interaction  
- Searchable by user, patient, and date  

###  Versioning
- Every patient update is saved  
- One-click revert to previous version  

###  QMS (Data Quality)
- Detect incomplete or inconsistent fields  
- Suggest automatic or manual fixes  
- Approval workflow (Admin → Data Manager → Commit)  

###  Patient Portal
- Patients can:  
  - View their own history  
  - Download visit summaries  
  - Review consents  
  - View lab results  

###  Data Exporting & Reporting
- CSV export  
- FHIR-like JSON export  
- Admin reports (missing consent, critical labs, etc.)

---

##  High-Level Sequence (HLS) / User Journey

### **1. Admin Onboarding**
1. Admin sets up organization  
2. Admin invites clinicians & data managers  
3. Invited users create their accounts  

### **2. Clinician Workflow**
1. Log in  
2. Create a new patient  
3. Add clinical encounters  
4. Upload documents  
5. Review full patient record  

### **3. Data Manager Workflow**
1. Upload lab results  
2. Validate flagged critical values  
3. Resolve QMS violations  
4. Approve corrections  

### **4. Patient Workflow**
1. Log in to patient portal  
2. View personal record  
3. Download summaries  
4. Review consent preferences  

### **5. Admin Workflow**
1. Manage users & permissions  
2. View audit logs  
3. Track data quality issues  
4. Generate reports  

---

## Quick Start

```bash
# 1. Install frontend and backend dependencies
npm install
cd backend && npm install

# 2. Configure backend/.env (see backend/README.md for required variables)

# 3. Start backend and frontend dev servers
cd backend && npm run dev
npm run dev
```

## License

Released under the [MIT License](LICENSE).
