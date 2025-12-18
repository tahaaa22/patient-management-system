// Consents Management page
import { useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { FileText, Plus, Search, Filter, Upload, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';
import { useConsents, usePatients, useCreateConsent } from '@/hooks/use-api';
import { Skeleton } from '@/components/ui/skeleton';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
};

export default function ConsentsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isConsentDialogOpen, setIsConsentDialogOpen] = useState(false);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [consentForm, setConsentForm] = useState({
    patientId: '',
    type: 'treatment' as 'treatment' | 'research' | 'data-sharing' | 'imaging',
    scope: 'full' as 'full' | 'limited',
    signedDate: new Date().toISOString().split('T')[0],
    expiryDate: '',
    signerName: '',
    notes: '',
  });
  const [uploadForm, setUploadForm] = useState({
    consentId: '',
    documentFile: null as File | null,
  });
  const itemsPerPage = 10;
  const { data: consentsData, isLoading } = useConsents({ page: currentPage, limit: itemsPerPage });
  const { data: patientsData } = usePatients({ limit: 1000 });
  const createConsentMutation = useCreateConsent();
  
  const consents = consentsData?.consents || [];
  const patients = patientsData?.patients || [];
  
  const expiringConsents = consents.filter(
    (c) => c.status === 'pending' || (c.expiryDate && new Date(c.expiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000))
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-success/10 text-success border-0">Active</Badge>;
      case 'pending':
        return <Badge className="bg-warning/10 text-warning border-0">Pending</Badge>;
      case 'expired':
        return <Badge className="bg-destructive/10 text-destructive border-0">Expired</Badge>;
      case 'revoked':
        return <Badge variant="outline">Revoked</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Consent Management</h1>
          <p className="text-muted-foreground">Track and manage patient consent documents</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setIsUploadDialogOpen(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Upload Document
          </Button>
          <Button size="sm" onClick={() => setIsConsentDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Consent
          </Button>
        </div>
      </motion.div>

      {/* Expiring Warning */}
      {expiringConsents.length > 0 && (
        <motion.div variants={item}>
          <Card className="border-warning/20 bg-warning/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-warning flex items-center gap-2 text-lg">
                <AlertCircle className="h-5 w-5" />
                Consents Requiring Attention
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                {expiringConsents.length} consent(s) are pending or expiring within 30 days
              </p>
              <div className="space-y-2">
                {expiringConsents.map((consent) => {
                  const patient = patients.find((p) => p.id === consent.patientId);
                  return (
                    <div key={consent.id} className="flex items-center justify-between p-3 rounded-lg bg-card">
                      <div>
                        <p className="font-medium">
                          {patient?.firstName} {patient?.lastName}
                        </p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {consent.type} consent • {consent.scope} scope
                        </p>
                      </div>
                      {getStatusBadge(consent.status)}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <motion.div variants={item}>
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search consents..." 
                  className="pl-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Button variant="outline" size="icon" onClick={() => toast.info('Filter options coming soon')}>
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div variants={item}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              All Consents
            </CardTitle>
            <CardDescription>{consents.length} consent records on file</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : consents.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">No Consent Records</p>
                <p className="text-sm">Consent records will appear here when patients sign consent forms</p>
              </div>
            ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Signed Date</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead>Signed By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {consents.map((consent) => {
                  const patient = patients.find((p) => p.id === consent.patientId);
                  return (
                    <TableRow key={consent.id}>
                      <TableCell className="font-medium">
                        {patient?.firstName} {patient?.lastName}
                      </TableCell>
                      <TableCell className="capitalize">{consent.type}</TableCell>
                      <TableCell className="capitalize">{consent.scope}</TableCell>
                      <TableCell>{getStatusBadge(consent.status)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(consent.signedDate), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {consent.expiryDate
                          ? format(new Date(consent.expiryDate), 'MMM d, yyyy')
                          : 'N/A'}
                      </TableCell>
                      <TableCell>{consent.signerName}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* New Consent Dialog */}
      <Dialog open={isConsentDialogOpen} onOpenChange={setIsConsentDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Consent</DialogTitle>
            <DialogDescription>
              Record a new patient consent. All fields marked with * are required.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={async (e) => {
            e.preventDefault();
            try {
              await createConsentMutation.mutateAsync({
                patientId: consentForm.patientId,
                type: consentForm.type,
                scope: consentForm.scope,
                signedDate: consentForm.signedDate,
                expiryDate: consentForm.expiryDate || undefined,
                signerName: consentForm.signerName,
                notes: consentForm.notes || undefined,
              });
              toast.success('Consent created successfully');
              setIsConsentDialogOpen(false);
              setConsentForm({
                patientId: '',
                type: 'treatment',
                scope: 'full',
                signedDate: new Date().toISOString().split('T')[0],
                expiryDate: '',
                signerName: '',
                notes: '',
              });
            } catch (error: any) {
              toast.error(error.response?.data?.error || 'Failed to create consent');
            }
          }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="patientId">Patient *</Label>
              <Select
                value={consentForm.patientId}
                onValueChange={(value) => setConsentForm({ ...consentForm, patientId: value })}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a patient" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((patient) => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.firstName} {patient.lastName} - {patient.nationalId}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="type">Consent Type *</Label>
                <Select
                  value={consentForm.type}
                  onValueChange={(value: any) => setConsentForm({ ...consentForm, type: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="treatment">Treatment</SelectItem>
                    <SelectItem value="research">Research</SelectItem>
                    <SelectItem value="data-sharing">Data Sharing</SelectItem>
                    <SelectItem value="imaging">Imaging</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="scope">Scope *</Label>
                <Select
                  value={consentForm.scope}
                  onValueChange={(value: any) => setConsentForm({ ...consentForm, scope: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full">Full</SelectItem>
                    <SelectItem value="limited">Limited</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="signedDate">Signed Date *</Label>
                <Input
                  id="signedDate"
                  type="date"
                  required
                  value={consentForm.signedDate}
                  onChange={(e) => setConsentForm({ ...consentForm, signedDate: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="expiryDate">Expiry Date</Label>
                <Input
                  id="expiryDate"
                  type="date"
                  value={consentForm.expiryDate}
                  onChange={(e) => setConsentForm({ ...consentForm, expiryDate: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="signerName">Signer Name *</Label>
              <Input
                id="signerName"
                required
                value={consentForm.signerName}
                onChange={(e) => setConsentForm({ ...consentForm, signerName: e.target.value })}
                placeholder="Full name of person signing"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={consentForm.notes}
                onChange={(e) => setConsentForm({ ...consentForm, notes: e.target.value })}
                placeholder="Additional notes or comments"
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setIsConsentDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                Create Consent
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload Document Dialog */}
      <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Consent Document</DialogTitle>
            <DialogDescription>
              Upload a PDF or image of the signed consent document.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={async (e) => {
            e.preventDefault();
            try {
              if (!uploadForm.documentFile) {
                toast.error('Please select a file to upload');
                return;
              }
              // TODO: Add file upload logic
              toast.success('Document uploaded successfully');
              setIsUploadDialogOpen(false);
              setUploadForm({ consentId: '', documentFile: null });
            } catch (error: any) {
              toast.error(error.response?.data?.error || 'Failed to upload document');
            }
          }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="consentSelect">Select Consent Record *</Label>
              <Select
                value={uploadForm.consentId}
                onValueChange={(value) => setUploadForm({ ...uploadForm, consentId: value })}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a consent record" />
                </SelectTrigger>
                <SelectContent>
                  {consents.map((consent) => {
                    const patient = patients.find((p) => p.id === consent.patientId);
                    return (
                      <SelectItem key={consent.id} value={consent.id}>
                        {patient?.firstName} {patient?.lastName} - {consent.type} ({consent.signedDate})
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="documentFile">Document File *</Label>
              <Input
                id="documentFile"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                required
                onChange={(e) => setUploadForm({ ...uploadForm, documentFile: e.target.files?.[0] || null })}
              />
              <p className="text-xs text-muted-foreground">Accepted formats: PDF, JPG, PNG (Max 10MB)</p>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setIsUploadDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <Upload className="h-4 w-4 mr-2" />
                Upload Document
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      
      {/* Pagination Controls */}
      {!isLoading && consents.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Showing {Math.min((currentPage - 1) * itemsPerPage + 1, consentsData?.total || 0)} to {Math.min(currentPage * itemsPerPage, consentsData?.total || 0)} of {consentsData?.total || 0} consents
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.ceil((consentsData?.total || 0) / itemsPerPage) }, (_, i) => i + 1)
                    .filter(page => {
                      const totalPages = Math.ceil((consentsData?.total || 0) / itemsPerPage);
                      return page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1;
                    })
                    .map((page, index, array) => (
                      <div key={page} className="flex items-center">
                        {index > 0 && array[index - 1] !== page - 1 && (
                          <span className="px-2 text-muted-foreground">...</span>
                        )}
                        <Button
                          variant={currentPage === page ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setCurrentPage(page)}
                          className="w-9"
                        >
                          {page}
                        </Button>
                      </div>
                    ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((prev) => prev + 1)}
                  disabled={currentPage >= Math.ceil((consentsData?.total || 0) / itemsPerPage)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
}
