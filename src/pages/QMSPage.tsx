// QMS Data Quality Management page
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  ClipboardList,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Wand2,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { DataIssue } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { toast as sonnerToast } from 'sonner';
import { usePatients, useConsents, useEncounters, useUpdatePatient } from '@/hooks/use-api';
import { useQueryClient } from '@tanstack/react-query';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
};

export default function QMSPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [issues, setIssues] = useState<DataIssue[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<DataIssue | null>(null);
  const [isFixModalOpen, setIsFixModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isFixing, setIsFixing] = useState(false);
  const [lastScanTime, setLastScanTime] = useState<Date | null>(null);
  
  const updatePatient = useUpdatePatient();

  // Fetch real data
  const { data: patientsData, isLoading: patientsLoading } = usePatients({ limit: 1000 });
  const { data: consentsData, isLoading: consentsLoading } = useConsents({ limit: 1000 });
  const { data: encountersData, isLoading: encountersLoading } = useEncounters({ limit: 1000 });

  const isLoading = patientsLoading || consentsLoading || encountersLoading;

  // Run initial scan when data loads
  useEffect(() => {
    if (!isLoading && patientsData && !lastScanTime) {
      runDataQualityScan();
    }
  }, [isLoading, patientsData]);

  const runDataQualityScan = async () => {
    setIsScanning(true);
    sonnerToast.info('Running data quality scan...');
    
    // Simulate scan time
    await new Promise(resolve => setTimeout(resolve, 1000));

    const newIssues: DataIssue[] = [];
    const patients = patientsData?.patients || [];
    const consents = consentsData?.consents || [];
    const encounters = encountersData?.encounters || [];

    // Scan patients for data quality issues
    patients.forEach((patient: any) => {
      // Check for missing phone
      if (!patient.phone || patient.phone.trim() === '') {
        newIssues.push({
          id: `missing-phone-${patient.id}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          field: 'phone',
          issueType: 'missing',
          currentValue: '',
          suggestedValue: null,
          status: 'open',
          createdAt: new Date().toISOString(),
        });
      }

      // Check for invalid phone format (Egyptian phone should be 11 digits starting with 01)
      if (patient.phone && !/^01[0125]\d{8}$/.test(patient.phone.replace(/\D/g, ''))) {
        newIssues.push({
          id: `invalid-phone-${patient.id}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          field: 'phone',
          issueType: 'invalid',
          currentValue: patient.phone,
          suggestedValue: null,
          status: 'open',
          createdAt: new Date().toISOString(),
        });
      }

      // Check for missing email
      if (!patient.email || patient.email.trim() === '') {
        newIssues.push({
          id: `missing-email-${patient.id}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          field: 'email',
          issueType: 'missing',
          currentValue: '',
          suggestedValue: patient.firstName && patient.lastName 
            ? `${patient.firstName.toLowerCase()}.${patient.lastName.toLowerCase()}@email.com`
            : null,
          status: 'open',
          createdAt: new Date().toISOString(),
        });
      }

      // Check for missing blood type
      if (!patient.bloodType || patient.bloodType === 'unknown') {
        newIssues.push({
          id: `missing-blood-${patient.id}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          field: 'bloodType',
          issueType: 'missing',
          currentValue: patient.bloodType || '',
          suggestedValue: null,
          status: 'open',
          createdAt: new Date().toISOString(),
        });
      }

      // Check for missing date of birth
      if (!patient.dateOfBirth) {
        newIssues.push({
          id: `missing-dob-${patient.id}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          field: 'dateOfBirth',
          issueType: 'missing',
          currentValue: '',
          suggestedValue: null,
          status: 'open',
          createdAt: new Date().toISOString(),
        });
      }

      // Check for future date of birth (invalid)
      if (patient.dateOfBirth && new Date(patient.dateOfBirth) > new Date()) {
        newIssues.push({
          id: `invalid-dob-${patient.id}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          field: 'dateOfBirth',
          issueType: 'invalid',
          currentValue: patient.dateOfBirth,
          suggestedValue: null,
          status: 'open',
          createdAt: new Date().toISOString(),
        });
      }

      // Check for missing national ID
      if (!patient.nationalId || patient.nationalId.trim() === '') {
        newIssues.push({
          id: `missing-nationalid-${patient.id}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          field: 'nationalId',
          issueType: 'missing',
          currentValue: '',
          suggestedValue: null,
          status: 'open',
          createdAt: new Date().toISOString(),
        });
      }

      // Check for invalid national ID format (Egyptian: 14 digits)
      if (patient.nationalId && !/^\d{14}$/.test(patient.nationalId)) {
        newIssues.push({
          id: `invalid-nationalid-${patient.id}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          field: 'nationalId',
          issueType: 'invalid',
          currentValue: patient.nationalId,
          suggestedValue: null,
          status: 'open',
          createdAt: new Date().toISOString(),
        });
      }

      // Check for missing address
      if (!patient.address?.street && !patient.addressStreet) {
        newIssues.push({
          id: `missing-address-${patient.id}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          field: 'address',
          issueType: 'missing',
          currentValue: '',
          suggestedValue: null,
          status: 'open',
          createdAt: new Date().toISOString(),
        });
      }
    });

    // Check for expired consents
    const now = new Date();
    consents.forEach((consent: any) => {
      if (consent.expiryDate && new Date(consent.expiryDate) < now && consent.status === 'active') {
        newIssues.push({
          id: `expired-consent-${consent.id}`,
          patientId: consent.patientId,
          patientName: consent.patientName || 'Unknown Patient',
          field: 'consent.status',
          issueType: 'inconsistent',
          currentValue: 'active (but expired)',
          suggestedValue: 'expired',
          status: 'open',
          createdAt: new Date().toISOString(),
        });
      }
    });

    // Check for encounters with missing notes
    encounters.forEach((encounter: any) => {
      if (encounter.status === 'completed' && (!encounter.notes || encounter.notes.trim() === '')) {
        newIssues.push({
          id: `missing-notes-${encounter.id}`,
          patientId: encounter.patientId,
          patientName: encounter.patientName || 'Unknown Patient',
          field: 'encounter.notes',
          issueType: 'missing',
          currentValue: '',
          suggestedValue: null,
          status: 'open',
          createdAt: new Date().toISOString(),
        });
      }
    });

    setIssues(newIssues);
    setLastScanTime(new Date());
    setIsScanning(false);
    sonnerToast.success(`Scan complete. Found ${newIssues.length} issue${newIssues.length !== 1 ? 's' : ''}.`);
  };

  const openIssues = issues.filter((i) => i.status === 'open');
  const resolvedIssues = issues.filter((i) => i.status === 'resolved');

  const getIssueTypeIcon = (type: DataIssue['issueType']) => {
    switch (type) {
      case 'missing':
        return <XCircle className="h-4 w-4 text-destructive" />;
      case 'invalid':
        return <AlertTriangle className="h-4 w-4 text-warning" />;
      case 'inconsistent':
        return <RefreshCw className="h-4 w-4 text-info" />;
      case 'duplicate':
        return <ClipboardList className="h-4 w-4 text-muted-foreground" />;
      default:
        return null;
    }
  };

  const handleAutoFix = (issue: DataIssue) => {
    setSelectedIssue(issue);
    setIsFixModalOpen(true);
  };

  const handleViewIssue = (issue: DataIssue) => {
    setSelectedIssue(issue);
    setIsViewModalOpen(true);
  };

  const confirmFix = async () => {
    if (selectedIssue && selectedIssue.suggestedValue) {
      setIsFixing(true);
      try {
        // Map field names to API field names
        const fieldMapping: Record<string, string> = {
          'phone': 'phone',
          'email': 'email',
          'bloodType': 'bloodType',
          'dateOfBirth': 'dateOfBirth',
          'nationalId': 'nationalId',
          'address': 'address',
        };
        
        const apiField = fieldMapping[selectedIssue.field] || selectedIssue.field;
        const updateData = { [apiField]: selectedIssue.suggestedValue };
        
        await updatePatient.mutateAsync({
          id: selectedIssue.patientId,
          data: updateData,
        });
        
        // Mark issue as resolved locally
        setIssues((prev) =>
          prev.map((i) =>
            i.id === selectedIssue.id
              ? { ...i, status: 'resolved' as const, resolvedAt: new Date().toISOString() }
              : i
          )
        );
        
        // Refresh data
        queryClient.invalidateQueries({ queryKey: ['patients'] });
        
        toast({
          title: 'Issue Fixed',
          description: `Successfully updated ${selectedIssue.field} for ${selectedIssue.patientName}.`,
        });
      } catch (error) {
        toast({
          title: 'Fix Failed',
          description: 'Failed to apply the fix. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setIsFixing(false);
      }
    }
    setIsFixModalOpen(false);
    setSelectedIssue(null);
  };

  const dismissIssue = (issue: DataIssue) => {
    setIssues((prev) =>
      prev.map((i) =>
        i.id === issue.id
          ? { ...i, status: 'resolved' as const, resolvedAt: new Date().toISOString() }
          : i
      )
    );
    toast({
      title: 'Issue Dismissed',
      description: `Issue for ${issue.patientName} has been dismissed.`,
    });
  };

  const dataQualityScore = issues.length === 0 
    ? 100 
    : Math.round(((issues.length - openIssues.length) / Math.max(issues.length, 1)) * 100);

  const totalRecordsScanned = (patientsData?.patients?.length || 0) + 
    (consentsData?.consents?.length || 0) + 
    (encountersData?.encounters?.length || 0);

  // Group issues by type for stats
  const issuesByType = {
    missing: openIssues.filter(i => i.issueType === 'missing').length,
    invalid: openIssues.filter(i => i.issueType === 'invalid').length,
    inconsistent: openIssues.filter(i => i.issueType === 'inconsistent').length,
    duplicate: openIssues.filter(i => i.issueType === 'duplicate').length,
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Data Quality Management</h1>
          <p className="text-muted-foreground">
            Monitor and resolve data quality issues across patient records
            {lastScanTime && (
              <span className="ml-2 text-xs">
                (Last scan: {format(lastScanTime, 'h:mm a')})
              </span>
            )}
          </p>
        </div>
        <Button 
          size="sm" 
          variant="outline" 
          onClick={runDataQualityScan}
          disabled={isScanning || isLoading}
        >
          {isScanning ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Scanning...
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4 mr-2" />
              Run Scan
            </>
          )}
        </Button>
      </motion.div>

      {/* Stats Cards */}
      <motion.div variants={item} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Data Quality Score</p>
                <p className="text-3xl font-bold">{dataQualityScore}%</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-success/10 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-success" />
              </div>
            </div>
            <Progress value={dataQualityScore} className="mt-4 h-2" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Open Issues</p>
                <p className="text-3xl font-bold">{openIssues.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {issuesByType.missing > 0 && (
                <Badge variant="outline" className="text-xs">Missing: {issuesByType.missing}</Badge>
              )}
              {issuesByType.invalid > 0 && (
                <Badge variant="outline" className="text-xs">Invalid: {issuesByType.invalid}</Badge>
              )}
              {issuesByType.inconsistent > 0 && (
                <Badge variant="outline" className="text-xs">Inconsistent: {issuesByType.inconsistent}</Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Records Scanned</p>
                <p className="text-3xl font-bold">{totalRecordsScanned}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <ClipboardList className="h-6 w-6 text-primary" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {patientsData?.patients?.length || 0} patients, {consentsData?.consents?.length || 0} consents, {encountersData?.encounters?.length || 0} encounters
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Auto-Fixable</p>
                <p className="text-3xl font-bold">
                  {openIssues.filter((i) => i.suggestedValue).length}
                </p>
              </div>
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Wand2 className="h-6 w-6 text-primary" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Issues with suggested fixes
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Issues List */}
      <motion.div variants={item}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-primary" />
              Data Quality Issues
            </CardTitle>
            <CardDescription>
              Review and resolve data inconsistencies across patient records
            </CardDescription>
          </CardHeader>
          <CardContent>
            {openIssues.length > 0 ? (
              <div className="space-y-4">
                {openIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className="flex items-start justify-between p-4 rounded-lg border bg-card"
                  >
                    <div className="flex items-start gap-4">
                      {getIssueTypeIcon(issue.issueType)}
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">{issue.patientName}</h4>
                          <Badge variant="outline" className="capitalize">
                            {issue.issueType}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Field: <span className="font-mono">{issue.field}</span>
                        </p>
                        {issue.currentValue && (
                          <p className="text-sm text-muted-foreground">
                            Current: <span className="font-mono">{issue.currentValue}</span>
                          </p>
                        )}
                        {issue.suggestedValue && (
                          <p className="text-sm text-success">
                            Suggested: <span className="font-mono">{issue.suggestedValue}</span>
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground mt-2">
                          Detected: {format(new Date(issue.createdAt), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {issue.suggestedValue && (
                        <Button size="sm" onClick={() => handleAutoFix(issue)}>
                          <Wand2 className="h-4 w-4 mr-2" />
                          Auto-Fix
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => handleViewIssue(issue)}>
                        View Details
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => dismissIssue(issue)}>
                        Dismiss
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <CheckCircle className="h-12 w-12 text-success mx-auto mb-4" />
                <h3 className="text-lg font-medium">All Clear!</h3>
                <p className="text-muted-foreground">No data quality issues detected.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Fix Confirmation Modal */}
      <Dialog open={isFixModalOpen} onOpenChange={setIsFixModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Data Fix</DialogTitle>
            <DialogDescription>
              This action will update the patient record with the suggested value.
            </DialogDescription>
          </DialogHeader>
          {selectedIssue && (
            <div className="space-y-4 py-4">
              <div className="p-4 rounded-lg bg-muted">
                <p className="text-sm">
                  <strong>Patient:</strong> {selectedIssue.patientName}
                </p>
                <p className="text-sm">
                  <strong>Field:</strong> {selectedIssue.field}
                </p>
                <p className="text-sm">
                  <strong>Current Value:</strong>{' '}
                  <span className="font-mono text-destructive">
                    {selectedIssue.currentValue || '(empty)'}
                  </span>
                </p>
                <p className="text-sm">
                  <strong>New Value:</strong>{' '}
                  <span className="font-mono text-success">
                    {selectedIssue.suggestedValue || '(none)'}
                  </span>
                </p>
              </div>
              <p className="text-sm text-muted-foreground">
                This change will be logged in the audit trail and can be reverted if needed.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFixModalOpen(false)} disabled={isFixing}>
              Cancel
            </Button>
            <Button onClick={confirmFix} disabled={isFixing}>
              {isFixing ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4 mr-2" />
              )}
              {isFixing ? 'Applying...' : 'Approve Fix'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Issue Modal */}
      <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Issue Details</DialogTitle>
            <DialogDescription>
              Detailed information about the data quality issue
            </DialogDescription>
          </DialogHeader>
          {selectedIssue && (
            <div className="space-y-4 py-4">
              <div className="grid gap-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                  <span className="text-sm text-muted-foreground">Patient</span>
                  <span className="font-medium">{selectedIssue.patientName}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                  <span className="text-sm text-muted-foreground">Patient ID</span>
                  <span className="font-mono text-sm">{selectedIssue.patientId}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                  <span className="text-sm text-muted-foreground">Issue Type</span>
                  <Badge variant="outline" className="capitalize">{selectedIssue.issueType}</Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                  <span className="text-sm text-muted-foreground">Field</span>
                  <span className="font-mono">{selectedIssue.field}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                  <span className="text-sm text-muted-foreground">Current Value</span>
                  <span className={`font-mono ${selectedIssue.currentValue ? '' : 'text-muted-foreground italic'}`}>
                    {selectedIssue.currentValue || '(empty)'}
                  </span>
                </div>
                {selectedIssue.suggestedValue && (
                  <div className="flex items-center justify-between p-3 rounded-lg bg-success/10 border border-success/20">
                    <span className="text-sm text-muted-foreground">Suggested Fix</span>
                    <span className="font-mono text-success">{selectedIssue.suggestedValue}</span>
                  </div>
                )}
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                  <span className="text-sm text-muted-foreground">Detected</span>
                  <span className="text-sm">{format(new Date(selectedIssue.createdAt), 'MMM d, yyyy h:mm a')}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="flex gap-2">
            {selectedIssue?.suggestedValue && (
              <Button onClick={() => {
                setIsViewModalOpen(false);
                handleAutoFix(selectedIssue);
              }}>
                <Wand2 className="h-4 w-4 mr-2" />
                Auto-Fix
              </Button>
            )}
            <Button variant="outline" onClick={() => {
              if (selectedIssue) dismissIssue(selectedIssue);
              setIsViewModalOpen(false);
            }}>
              Dismiss Issue
            </Button>
            <Button variant="ghost" onClick={() => setIsViewModalOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
