// Encounter Details Page
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  ArrowLeft,
  Stethoscope,
  User,
  Calendar,
  Clock,
  FileText,
  Heart,
  Thermometer,
  Activity,
  Pill,
  ClipboardList,
  Edit,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useEncounter, usePatient } from '@/hooks/use-api';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
};

export default function EncounterDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: encounter, isLoading, error } = useEncounter(id || '');
  const { data: patient } = usePatient(encounter?.patientId || '');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'default';
      case 'scheduled':
        return 'secondary';
      case 'in-progress':
        return 'outline';
      case 'cancelled':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'emergency':
        return 'destructive';
      case 'routine':
        return 'default';
      case 'follow-up':
        return 'secondary';
      case 'initial':
        return 'outline';
      case 'procedure':
        return 'default';
      default:
        return 'secondary';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (error || !encounter) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-xl font-semibold mb-2">Encounter Not Found</h2>
        <p className="text-muted-foreground mb-4">
          The encounter you're looking for doesn't exist or has been removed.
        </p>
        <Button onClick={() => navigate('/encounters')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Encounters
        </Button>
      </div>
    );
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/encounters')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">Encounter Details</h1>
              <Badge variant={getStatusColor(encounter.status)} className="capitalize">
                {encounter.status}
              </Badge>
            </div>
            <p className="text-muted-foreground">
              {format(new Date(encounter.dateTime), 'MMMM d, yyyy h:mm a')}
            </p>
          </div>
        </div>
        <Button variant="outline" onClick={() => navigate(`/encounters/${id}/edit`)}>
          <Edit className="h-4 w-4 mr-2" />
          Edit Encounter
        </Button>
      </motion.div>

      {/* Patient & Encounter Info */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Patient Card */}
        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Patient Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {patient ? (
                <>
                  <div 
                    className="flex items-center gap-4 p-3 rounded-lg border cursor-pointer hover:bg-accent/50 transition-colors"
                    onClick={() => navigate(`/patients/${encounter.patientId}`)}
                  >
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold">
                        {patient.firstName} {patient.lastName}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        ID: {patient.nationalId}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Gender</p>
                      <p className="font-medium capitalize">{patient.gender}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Blood Type</p>
                      <p className="font-medium">{patient.bloodtype || 'N/A'}</p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  Patient information not available
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Encounter Info Card */}
        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Stethoscope className="h-5 w-5" />
                Encounter Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Type</p>
                  <Badge variant={getTypeColor(encounter.type)} className="capitalize mt-1">
                    {encounter.type}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge variant={getStatusColor(encounter.status)} className="capitalize mt-1">
                    {encounter.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date & Time</p>
                  <p className="font-medium">
                    {format(new Date(encounter.dateTime), 'MMM d, yyyy')}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(encounter.dateTime), 'h:mm a')}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Clinician</p>
                  <p className="font-medium">Dr. {encounter.clinicianName}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Vitals */}
      {encounter.vitals && (
        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Vital Signs
              </CardTitle>
              <CardDescription>Recorded during this encounter</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {encounter.vitals.bloodPressureSystolic && (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                      <Heart className="h-5 w-5 text-red-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Blood Pressure</p>
                      <p className="font-semibold">
                        {encounter.vitals.bloodPressureSystolic}/{encounter.vitals.bloodPressureDiastolic} mmHg
                      </p>
                    </div>
                  </div>
                )}
                {encounter.vitals.heartRate && (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-pink-100 dark:bg-pink-900/30 flex items-center justify-center">
                      <Activity className="h-5 w-5 text-pink-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Heart Rate</p>
                      <p className="font-semibold">{encounter.vitals.heartRate} bpm</p>
                    </div>
                  </div>
                )}
                {encounter.vitals.temperature && (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                      <Thermometer className="h-5 w-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Temperature</p>
                      <p className="font-semibold">{encounter.vitals.temperature}°C</p>
                    </div>
                  </div>
                )}
                {encounter.vitals.spO2 && (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                      <Activity className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">SpO2</p>
                      <p className="font-semibold">{encounter.vitals.spO2}%</p>
                    </div>
                  </div>
                )}
                {encounter.vitals.respiratoryRate && (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                      <Activity className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Respiratory Rate</p>
                      <p className="font-semibold">{encounter.vitals.respiratoryRate} /min</p>
                    </div>
                  </div>
                )}
                {encounter.vitals.weight && (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                      <User className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Weight</p>
                      <p className="font-semibold">{encounter.vitals.weight} kg</p>
                    </div>
                  </div>
                )}
                {encounter.vitals.height && (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                      <User className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Height</p>
                      <p className="font-semibold">{encounter.vitals.height} cm</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Clinical Notes */}
      {encounter.notes && (
        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Clinical Notes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <p className="whitespace-pre-wrap">{encounter.notes}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Diagnoses */}
      {encounter.diagnoses && encounter.diagnoses.length > 0 && (
        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5" />
                Diagnoses
              </CardTitle>
              <CardDescription>
                {encounter.diagnoses.length} diagnosis{encounter.diagnoses.length !== 1 ? 'es' : ''} recorded
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {encounter.diagnoses.map((diagnosis: any, index: number) => (
                  <div key={diagnosis.id || index} className="flex items-start gap-4 p-3 rounded-lg border">
                    <div className="h-10 w-10 rounded-lg bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center shrink-0">
                      <ClipboardList className="h-5 w-5 text-yellow-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{diagnosis.code}</Badge>
                        <Badge variant={diagnosis.status === 'active' ? 'default' : 'secondary'} className="capitalize">
                          {diagnosis.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm">{diagnosis.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Medications */}
      {encounter.medications && encounter.medications.length > 0 && (
        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Pill className="h-5 w-5" />
                Medications
              </CardTitle>
              <CardDescription>
                {encounter.medications.length} medication{encounter.medications.length !== 1 ? 's' : ''} prescribed
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {encounter.medications.map((medication: any, index: number) => (
                  <div key={medication.id || index} className="flex items-start gap-4 p-3 rounded-lg border">
                    <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                      <Pill className="h-5 w-5 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{medication.name}</p>
                      <div className="flex flex-wrap gap-2 mt-1">
                        <Badge variant="outline">{medication.dosage}</Badge>
                        <Badge variant="secondary">{medication.frequency}</Badge>
                      </div>
                      {(medication.startDate || medication.endDate) && (
                        <p className="text-sm text-muted-foreground mt-2">
                          {medication.startDate && format(new Date(medication.startDate), 'MMM d, yyyy')}
                          {medication.startDate && medication.endDate && ' - '}
                          {medication.endDate && format(new Date(medication.endDate), 'MMM d, yyyy')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Procedures */}
      {encounter.procedures && encounter.procedures.length > 0 && (
        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Stethoscope className="h-5 w-5" />
                Procedures
              </CardTitle>
              <CardDescription>
                {encounter.procedures.length} procedure{encounter.procedures.length !== 1 ? 's' : ''} performed
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {encounter.procedures.map((procedure: any, index: number) => (
                  <div key={procedure.id || index} className="flex items-start gap-4 p-3 rounded-lg border">
                    <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                      <Stethoscope className="h-5 w-5 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{procedure.name}</p>
                      {procedure.description && (
                        <p className="text-sm text-muted-foreground mt-1">{procedure.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Metadata */}
      <motion.div variants={item}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Record Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Created At</p>
                <p className="font-medium">
                  {encounter.createdAt
                    ? format(new Date(encounter.createdAt), 'MMM d, yyyy h:mm a')
                    : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Last Updated</p>
                <p className="font-medium">
                  {encounter.updatedAt
                    ? format(new Date(encounter.updatedAt), 'MMM d, yyyy h:mm a')
                    : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Encounter ID</p>
                <p className="font-medium font-mono text-xs">{encounter.id}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Clinician ID</p>
                <p className="font-medium font-mono text-xs">{encounter.clinicianId}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
