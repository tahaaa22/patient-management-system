// Patient profile page with tabs for encounters, labs, documents, and audit
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format, differenceInYears } from 'date-fns';
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Shield,
  FileText,
  Stethoscope,
  FlaskConical,
  History,
  Edit,
  Download,
  AlertCircle,
  Heart,
  Thermometer,
  Activity,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePatient, usePatientEncounters, usePatientLabResults, usePatientConsents } from '@/hooks/use-api';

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

export default function PatientProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');

  // Fetch patient data
  const { data: patient, isLoading: patientLoading, isError } = usePatient(id || '');
  const { data: encountersData, isLoading: encountersLoading } = usePatientEncounters(id || '');
  const { data: labsData, isLoading: labsLoading } = usePatientLabResults(id || '');
  const { data: consentsData, isLoading: consentsLoading } = usePatientConsents(id || '');

  const encounters = encountersData?.encounters || [];
  const labResults = labsData?.labResults || [];
  const consents = consentsData?.consents || [];

  if (patientLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading patient data...</p>
      </div>
    );
  }

  if (isError || !patient) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold">Patient Not Found</h2>
        <p className="text-muted-foreground mb-4">
          The patient you're looking for doesn't exist.
        </p>
        <Button onClick={() => navigate('/patients')}>Back to Patients</Button>
      </div>
    );
  }

  const age = differenceInYears(new Date(), new Date(patient.dateOfBirth));
  const latestEncounter = encounters[0];

  const getConsentStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-success text-success-foreground';
      case 'pending':
        return 'bg-warning text-warning-foreground';
      case 'expired':
      case 'revoked':
        return 'bg-destructive text-destructive-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getLabStatusColor = (status: string) => {
    switch (status) {
      case 'normal':
        return 'status-active';
      case 'abnormal':
        return 'status-pending';
      case 'critical':
        return 'status-critical';
      default:
        return 'status-info';
    }
  };

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Back Button */}
      <motion.div variants={item}>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/patients')}
          className="mb-2"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Patients
        </Button>
      </motion.div>

      {/* Patient Header Card */}
      <motion.div variants={item}>
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
              {/* Patient Info */}
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <User className="h-8 w-8 text-primary" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold">
                      {patient.firstName} {patient.lastName}
                    </h1>
                    <Badge
                      variant={patient.status === 'active' ? 'default' : 'secondary'}
                    >
                      {patient.status}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground font-mono">
                    {patient.nationalId}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {age} years • {patient.gender}
                    </span>
                    <span className="flex items-center gap-1">
                      <Phone className="h-4 w-4" />
                      {patient.phone}
                    </span>
                    {patient.email && (
                      <span className="flex items-center gap-1">
                        <Mail className="h-4 w-4" />
                        {patient.email}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions & Consent Status */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Consent:</span>
                  <Badge className={getConsentStatusColor(patient.consentStatus)}>
                    {patient.consentStatus}
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                  <Button size="sm">
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Patient
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={item}>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:inline-grid">
            <TabsTrigger value="overview" className="gap-2">
              <User className="h-4 w-4 hidden sm:block" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="encounters" className="gap-2">
              <Stethoscope className="h-4 w-4 hidden sm:block" />
              Encounters
            </TabsTrigger>
            <TabsTrigger value="labs" className="gap-2">
              <FlaskConical className="h-4 w-4 hidden sm:block" />
              Labs
            </TabsTrigger>
            <TabsTrigger value="documents" className="gap-2">
              <FileText className="h-4 w-4 hidden sm:block" />
              Documents
            </TabsTrigger>
            <TabsTrigger value="audit" className="gap-2">
              <History className="h-4 w-4 hidden sm:block" />
              Audit
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Contact Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-1" />
                    <div className="text-sm">
                      <p>{patient.address.street}</p>
                      <p>
                        {patient.address.city}, {patient.address.state}{' '}
                        {patient.address.postalCode}
                      </p>
                      <p>{patient.address.country}</p>
                    </div>
                  </div>
                  <Separator />
                  <div>
                    <p className="text-sm font-medium mb-2">Emergency Contacts</p>
                    {patient.emergencyContacts.map((contact, index) => (
                      <div key={index} className="text-sm text-muted-foreground">
                        <p className="font-medium text-foreground">{contact.name}</p>
                        <p>
                          {contact.relationship} • {contact.phone}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Latest Vitals */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Latest Vitals</CardTitle>
                  <CardDescription>
                    {latestEncounter
                      ? format(new Date(latestEncounter.dateTime), 'MMM d, yyyy')
                      : 'No vitals recorded'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {latestEncounter?.vitals ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-destructive/10">
                          <Heart className="h-4 w-4 text-destructive" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Blood Pressure</p>
                          <p className="font-medium">
                            {latestEncounter.vitals.bloodPressureSystolic}/
                            {latestEncounter.vitals.bloodPressureDiastolic}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-success/10">
                          <Activity className="h-4 w-4 text-success" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Heart Rate</p>
                          <p className="font-medium">{latestEncounter.vitals.heartRate} bpm</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-warning/10">
                          <Thermometer className="h-4 w-4 text-warning" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Temperature</p>
                          <p className="font-medium">{latestEncounter.vitals.temperature}°F</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-info/10">
                          <Activity className="h-4 w-4 text-info" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">SpO2</p>
                          <p className="font-medium">{latestEncounter.vitals.spO2}%</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No vitals recorded</p>
                  )}
                </CardContent>
              </Card>

              {/* Consents */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Active Consents</CardTitle>
                </CardHeader>
                <CardContent>
                  {consents.length > 0 ? (
                    <div className="space-y-3">
                      {consents.map((consent) => (
                        <div
                          key={consent.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                        >
                          <div>
                            <p className="font-medium capitalize">{consent.type}</p>
                            <p className="text-xs text-muted-foreground">
                              {consent.scope} scope •{' '}
                              {format(new Date(consent.signedDate), 'MMM d, yyyy')}
                            </p>
                          </div>
                          <Badge className={getConsentStatusColor(consent.status)}>
                            {consent.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No consents on file</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Encounters Tab */}
          <TabsContent value="encounters">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Encounters</CardTitle>
                  <CardDescription>{encounters.length} total encounters</CardDescription>
                </div>
                <Button size="sm">
                  <Stethoscope className="h-4 w-4 mr-2" />
                  New Encounter
                </Button>
              </CardHeader>
              <CardContent>
                {encounters.length > 0 ? (
                  <div className="space-y-4">
                    {encounters.map((encounter) => (
                      <div
                        key={encounter.id}
                        className="p-4 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium capitalize">
                                {encounter.type} Visit
                              </h4>
                              <Badge variant="outline">{encounter.status}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              {encounter.clinicianName} •{' '}
                              {format(new Date(encounter.dateTime), 'MMM d, yyyy h:mm a')}
                            </p>
                            {encounter.notes && (
                              <p className="text-sm mt-2 line-clamp-2">{encounter.notes}</p>
                            )}
                            {encounter.diagnoses.length > 0 && (
                              <div className="flex gap-2 mt-2">
                                {encounter.diagnoses.map((dx, i) => (
                                  <Badge key={i} variant="secondary" className="text-xs">
                                    {dx.code}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center py-8 text-muted-foreground">
                    No encounters recorded
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Labs Tab */}
          <TabsContent value="labs">
            <Card>
              <CardHeader>
                <CardTitle>Lab Results</CardTitle>
                <CardDescription>{labResults.length} lab results on file</CardDescription>
              </CardHeader>
              <CardContent>
                {labResults.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Test Name</TableHead>
                        <TableHead>Value</TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {labResults.map((lab) => (
                        <TableRow key={lab.id}>
                          <TableCell className="font-medium">{lab.testName}</TableCell>
                          <TableCell>
                            {lab.value} {lab.unit}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {lab.referenceRange}
                          </TableCell>
                          <TableCell>
                            <span className={`status-pill ${getLabStatusColor(lab.status)}`}>
                              {lab.status}
                            </span>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {format(new Date(lab.date), 'MMM d, yyyy')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-center py-8 text-muted-foreground">
                    No lab results on file
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Documents Tab */}
          <TabsContent value="documents">
            <Card>
              <CardHeader>
                <CardTitle>Documents & Attachments</CardTitle>
                <CardDescription>Medical records and uploaded files</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center py-8 text-muted-foreground">
                  No documents uploaded
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Audit Tab */}
          <TabsContent value="audit">
            <Card>
              <CardHeader>
                <CardTitle>Audit Trail</CardTitle>
                <CardDescription>
                  Complete history of actions on this patient record
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-start gap-4 p-4 rounded-lg bg-muted/50">
                    <div className="h-2 w-2 rounded-full bg-primary mt-2" />
                    <div>
                      <p className="font-medium">Record Created</p>
                      <p className="text-sm text-muted-foreground">
                        Patient record created by Dr. Michael Chen
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(patient.createdAt), 'MMM d, yyyy h:mm a')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4 p-4 rounded-lg bg-muted/50">
                    <div className="h-2 w-2 rounded-full bg-primary mt-2" />
                    <div>
                      <p className="font-medium">Record Updated</p>
                      <p className="text-sm text-muted-foreground">
                        Patient information updated
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(patient.updatedAt), 'MMM d, yyyy h:mm a')}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </motion.div>
    </motion.div>
  );
}
