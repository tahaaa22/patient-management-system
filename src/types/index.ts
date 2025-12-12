// Core data types for the Patient Data Management System

export type UserRole = 'admin' | 'clinician' | 'data_manager' | 'patient';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  avatar?: string;
  createdAt: string;
  lastLogin?: string;
}

export type Gender = 'male' | 'female' | 'other' | 'unknown';

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
}

export interface Patient {
  id: string;
  nationalId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender;
  email?: string;
  phone: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  emergencyContacts: EmergencyContact[];
  consentStatus: 'active' | 'pending' | 'expired' | 'revoked';
  status: 'active' | 'inactive' | 'deceased';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface Vitals {
  bloodPressureSystolic: number;
  bloodPressureDiastolic: number;
  heartRate: number;
  temperature: number;
  spO2: number;
  respiratoryRate?: number;
  weight?: number;
  height?: number;
}

export interface Diagnosis {
  code: string; // ICD-10
  description: string;
  status: 'active' | 'resolved' | 'chronic';
}

export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate?: string;
}

export interface Encounter {
  id: string;
  patientId: string;
  clinicianId: string;
  clinicianName: string;
  dateTime: string;
  type: 'routine' | 'emergency' | 'follow-up' | 'initial' | 'procedure';
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  vitals?: Vitals;
  notes: string;
  diagnoses: Diagnosis[];
  procedures: string[];
  medications: Medication[];
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
}

export interface LabResult {
  id: string;
  patientId: string;
  testName: string;
  value: string;
  unit: string;
  referenceRange: string;
  status: 'normal' | 'abnormal' | 'critical';
  date: string;
  orderedBy: string;
  notes?: string;
}

export interface Attachment {
  id: string;
  name: string;
  type: 'pdf' | 'image' | 'document';
  url: string;
  size: number;
  uploadedAt: string;
  uploadedBy: string;
}

export interface Consent {
  id: string;
  patientId: string;
  type: 'treatment' | 'research' | 'data-sharing' | 'imaging';
  scope: 'full' | 'limited';
  status: 'active' | 'pending' | 'expired' | 'revoked';
  signedDate: string;
  expiryDate?: string;
  signerName: string;
  documentUrl?: string;
  notes?: string;
}

export interface AuditLogEntry {
  id: string;
  userId: string;
  userName: string;
  action: 'create' | 'update' | 'delete' | 'view' | 'export' | 'login' | 'logout';
  entityType: 'patient' | 'encounter' | 'lab' | 'consent' | 'user' | 'system';
  entityId: string;
  description: string;
  oldValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  ipAddress?: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'info' | 'warning' | 'critical' | 'success';
  title: string;
  message: string;
  read: boolean;
  actionUrl?: string;
  createdAt: string;
}

export interface DataIssue {
  id: string;
  patientId: string;
  patientName: string;
  field: string;
  issueType: 'missing' | 'invalid' | 'inconsistent' | 'duplicate';
  currentValue?: string;
  suggestedValue?: string;
  status: 'open' | 'pending-approval' | 'resolved' | 'ignored';
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface DashboardStats {
  totalPatients: number;
  activeEncounters: number;
  pendingLabs: number;
  criticalAlerts: number;
  todayAppointments: number;
  dataIssues: number;
}
