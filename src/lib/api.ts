// API client for backend communication
import axios from 'axios';
import type {
  User,
  Patient,
  Encounter,
  LabResult,
  Consent,
  AuditLogEntry,
  DashboardStats,
} from '@/types';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const authData = localStorage.getItem('pdms-auth');
    if (authData) {
      try {
        const parsed = JSON.parse(authData);
        // Zustand persist wraps state in a 'state' property
        const accessToken = parsed.state?.accessToken || parsed.accessToken;
        if (accessToken) {
          config.headers.Authorization = `Bearer ${accessToken}`;
        }
      } catch (error) {
        console.error('Error parsing auth data:', error);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If error is 403 and we haven't retried yet, try to refresh token
    if (error.response?.status === 403 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const authData = localStorage.getItem('pdms-auth');
        if (authData) {
          const parsed = JSON.parse(authData);
          // Zustand persist wraps state in a 'state' property
          const refreshToken = parsed.state?.refreshToken || parsed.refreshToken;
          const response = await axios.post(
            `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/auth/refresh`,
            { refreshToken }
          );
          
          const { accessToken } = response.data;
          
          // Update stored token
          if (parsed.state) {
            parsed.state.accessToken = accessToken;
          } else {
            parsed.accessToken = accessToken;
          }
          localStorage.setItem('pdms-auth', JSON.stringify(parsed));
          
          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, redirect to login
        localStorage.removeItem('pdms-auth');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: async (email: string, password: string) => {
    const response = await api.post<{
      accessToken: string;
      refreshToken: string;
      user: User;
    }>('/api/auth/login', { email, password });
    return response.data;
  },

  logout: async () => {
    await api.post('/api/auth/logout');
  },

  getCurrentUser: async () => {
    const response = await api.get<User>('/api/auth/me');
    return response.data;
  },

  refreshToken: async (refreshToken: string) => {
    const response = await api.post<{ accessToken: string }>('/api/auth/refresh', {
      refreshToken,
    });
    return response.data;
  },
};

// Patients API
export const patientsAPI = {
  getPatients: async (params?: { page?: number; limit?: number; search?: string }) => {
    const response = await api.get<{
      patients: Patient[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>('/api/patients', { params });
    return response.data;
  },

  getPatientById: async (id: string) => {
    const response = await api.get<Patient>(`/api/patients/${id}`);
    return response.data;
  },

  createPatient: async (patient: Partial<Patient>) => {
    const response = await api.post<Patient>('/api/patients', patient);
    return response.data;
  },

  updatePatient: async (id: string, patient: Partial<Patient>) => {
    const response = await api.put<Patient>(`/api/patients/${id}`, patient);
    return response.data;
  },

  getPatientVersions: async (id: string) => {
    const response = await api.get(`/api/patients/${id}/versions`);
    return response.data;
  },
};

// Encounters API
export const encountersAPI = {
  getEncounters: async (params?: { page?: number; limit?: number }) => {
    const response = await api.get<{
      encounters: Encounter[];
      total: number;
    }>('/api/encounters', { params });
    return response.data;
  },

  getEncounterById: async (id: string) => {
    const response = await api.get<Encounter>(`/api/encounters/${id}`);
    return response.data;
  },

  getPatientEncounters: async (patientId: string) => {
    const response = await api.get<{ encounters: Encounter[] }>(
      `/api/patients/${patientId}/encounters`
    );
    return response.data;
  },

  createEncounter: async (patientId: string, encounter: Partial<Encounter>) => {
    const response = await api.post<Encounter>(
      `/api/patients/${patientId}/encounters`,
      encounter
    );
    return response.data;
  },

  updateEncounter: async (id: string, encounter: Partial<Encounter>) => {
    const response = await api.put<Encounter>(`/api/encounters/${id}`, encounter);
    return response.data;
  },
};

// Lab Results API
export const labsAPI = {
  getLabResults: async (params?: { page?: number; limit?: number }) => {
    const response = await api.get<{
      labResults: LabResult[];
      total: number;
    }>('/api/labs', { params });
    return response.data;
  },

  getPatientLabResults: async (patientId: string) => {
    const response = await api.get<{ labResults: LabResult[] }>(
      `/api/patients/${patientId}/labs`
    );
    return response.data;
  },

  createLabResult: async (patientId: string, labResult: Partial<LabResult>) => {
    const response = await api.post<LabResult>(
      `/api/patients/${patientId}/labs`,
      labResult
    );
    return response.data;
  },
};

// Consents API
export const consentsAPI = {
  getConsents: async (params?: { page?: number; limit?: number }) => {
    const response = await api.get<{
      consents: Consent[];
      total: number;
    }>('/api/consents', { params });
    return response.data;
  },

  getPatientConsents: async (patientId: string) => {
    const response = await api.get<{ consents: Consent[] }>(
      `/api/patients/${patientId}/consents`
    );
    return response.data;
  },

  createConsent: async (consent: Partial<Consent>) => {
    const response = await api.post<Consent>('/api/consents', consent);
    return response.data;
  },

  updateConsent: async (id: string, consent: Partial<Consent>) => {
    const response = await api.put<Consent>(`/api/consents/${id}`, consent);
    return response.data;
  },
};

// Audit API
export const auditAPI = {
  getAuditLogs: async (params?: {
    page?: number;
    limit?: number;
    action?: string;
    entityType?: string;
  }) => {
    const response = await api.get<{
      logs: AuditLogEntry[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>('/api/audit', { params });
    return response.data;
  },
};

// Admin API
export const adminAPI = {
  getDashboardMetrics: async () => {
    const response = await api.get<DashboardStats>('/api/admin/dashboard');
    return response.data;
  },
};

export default api;
