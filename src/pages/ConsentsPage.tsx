// Consents Management page
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { FileText, Plus, Search, Filter, Upload, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { mockConsents, mockPatients } from '@/data/mockData';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
};

export default function ConsentsPage() {
  const expiringConsents = mockConsents.filter(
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
          <Button size="sm" variant="outline">
            <Upload className="h-4 w-4 mr-2" />
            Upload Document
          </Button>
          <Button size="sm">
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
                  const patient = mockPatients.find((p) => p.id === consent.patientId);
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
                <Input placeholder="Search consents..." className="pl-9" />
              </div>
              <Button variant="outline" size="icon">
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
            <CardDescription>{mockConsents.length} consent records on file</CardDescription>
          </CardHeader>
          <CardContent>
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
                {mockConsents.map((consent) => {
                  const patient = mockPatients.find((p) => p.id === consent.patientId);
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
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
