// React Query hooks for data fetching
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { patientsAPI, encountersAPI, labsAPI, consentsAPI, auditAPI, adminAPI } from '@/lib/api';
import { useToast } from './use-toast';

// Query keys
export const queryKeys = {
  patients: ['patients'] as const,
  patient: (id: string) => ['patients', id] as const,
  patientVersions: (id: string) => ['patients', id, 'versions'] as const,
  patientEncounters: (id: string) => ['patients', id, 'encounters'] as const,
  patientLabs: (id: string) => ['patients', id, 'labs'] as const,
  patientConsents: (id: string) => ['patients', id, 'consents'] as const,
  encounters: ['encounters'] as const,
  encounter: (id: string) => ['encounters', id] as const,
  labs: ['labs'] as const,
  consents: ['consents'] as const,
  auditLogs: ['audit-logs'] as const,
  dashboardStats: ['dashboard-stats'] as const,
};

// Dashboard Stats
export const useDashboardStats = () => {
  return useQuery({
    queryKey: queryKeys.dashboardStats,
    queryFn: adminAPI.getDashboardMetrics,
  });
};

// Patients
export const usePatients = (params?: { page?: number; limit?: number; search?: string }) => {
  return useQuery({
    queryKey: [...queryKeys.patients, params],
    queryFn: () => patientsAPI.getPatients(params),
  });
};

export const usePatient = (id: string) => {
  return useQuery({
    queryKey: queryKeys.patient(id),
    queryFn: async () => {
      console.log('🔍 Fetching patient with ID:', id);
      try {
        const data = await patientsAPI.getPatientById(id);
        console.log('✅ Patient data received:', data);
        return data;
      } catch (error) {
        console.error('❌ Error fetching patient:', error);
        throw error;
      }
    },
    enabled: !!id,
  });
};

export const useCreatePatient = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: patientsAPI.createPatient,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patients });
      toast({
        title: 'Success',
        description: 'Patient created successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to create patient',
        variant: 'destructive',
      });
    },
  });
};

export const useUpdatePatient = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      patientsAPI.updatePatient(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patients });
      queryClient.invalidateQueries({ queryKey: queryKeys.patient(variables.id) });
      toast({
        title: 'Success',
        description: 'Patient updated successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to update patient',
        variant: 'destructive',
      });
    },
  });
};

// Encounters
export const useEncounters = (params?: { page?: number; limit?: number }) => {
  return useQuery({
    queryKey: [...queryKeys.encounters, params],
    queryFn: () => encountersAPI.getEncounters(params),
  });
};

export const useEncounter = (id: string) => {
  return useQuery({
    queryKey: queryKeys.encounter(id),
    queryFn: () => encountersAPI.getEncounterById(id),
    enabled: !!id,
  });
};

export const usePatientEncounters = (patientId: string) => {
  return useQuery({
    queryKey: queryKeys.patientEncounters(patientId),
    queryFn: () => encountersAPI.getPatientEncounters(patientId),
    enabled: !!patientId,
  });
};

export const useCreateEncounter = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ patientId, data }: { patientId: string; data: any }) =>
      encountersAPI.createEncounter(patientId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.encounters });
      queryClient.invalidateQueries({
        queryKey: queryKeys.patientEncounters(variables.patientId),
      });
      toast({
        title: 'Success',
        description: 'Encounter created successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to create encounter',
        variant: 'destructive',
      });
    },
  });
};

// Lab Results
export const useLabResults = (params?: { page?: number; limit?: number }) => {
  return useQuery({
    queryKey: [...queryKeys.labs, params],
    queryFn: () => labsAPI.getLabResults(params),
  });
};

export const usePatientLabResults = (patientId: string) => {
  return useQuery({
    queryKey: queryKeys.patientLabs(patientId),
    queryFn: () => labsAPI.getPatientLabResults(patientId),
    enabled: !!patientId,
  });
};

export const useCreateLabResult = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ patientId, data }: { patientId: string; data: any }) =>
      labsAPI.createLabResult(patientId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.labs });
      queryClient.invalidateQueries({
        queryKey: queryKeys.patientLabs(variables.patientId),
      });
      toast({
        title: 'Success',
        description: 'Lab result created successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to create lab result',
        variant: 'destructive',
      });
    },
  });
};

// Consents
export const useConsents = (params?: { page?: number; limit?: number }) => {
  return useQuery({
    queryKey: [...queryKeys.consents, params],
    queryFn: () => consentsAPI.getConsents(params),
  });
};

export const usePatientConsents = (patientId: string) => {
  return useQuery({
    queryKey: queryKeys.patientConsents(patientId),
    queryFn: () => consentsAPI.getPatientConsents(patientId),
    enabled: !!patientId,
  });
};

export const useCreateConsent = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: consentsAPI.createConsent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.consents });
      toast({
        title: 'Success',
        description: 'Consent created successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to create consent',
        variant: 'destructive',
      });
    },
  });
};

// Audit Logs
export const useAuditLogs = (params?: {
  page?: number;
  limit?: number;
  action?: string;
  entityType?: string;
}) => {
  return useQuery({
    queryKey: [...queryKeys.auditLogs, params],
    queryFn: () => auditAPI.getAuditLogs(params),
  });
};
