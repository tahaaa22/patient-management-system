// Lab Results page
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { FlaskConical, Search, Filter, Upload, AlertTriangle } from 'lucide-react';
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
import { mockLabResults, mockPatients } from '@/data/mockData';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
};

export default function LabResultsPage() {
  const criticalLabs = mockLabResults.filter((l) => l.status === 'critical');

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'normal':
        return <Badge className="bg-success/10 text-success border-0">Normal</Badge>;
      case 'abnormal':
        return <Badge className="bg-warning/10 text-warning border-0">Abnormal</Badge>;
      case 'critical':
        return <Badge className="bg-destructive/10 text-destructive border-0">Critical</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Lab Results</h1>
          <p className="text-muted-foreground">View and manage laboratory test results</p>
        </div>
        <Button size="sm">
          <Upload className="h-4 w-4 mr-2" />
          Upload Results
        </Button>
      </motion.div>

      {/* Critical Alerts */}
      {criticalLabs.length > 0 && (
        <motion.div variants={item}>
          <Card className="border-destructive/20 bg-destructive/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-destructive flex items-center gap-2 text-lg">
                <AlertTriangle className="h-5 w-5" />
                Critical Lab Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {criticalLabs.map((lab) => {
                  const patient = mockPatients.find((p) => p.id === lab.patientId);
                  return (
                    <div key={lab.id} className="flex items-center justify-between p-3 rounded-lg bg-card">
                      <div>
                        <p className="font-medium">
                          {patient?.firstName} {patient?.lastName}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {lab.testName}: {lab.value} {lab.unit} (Ref: {lab.referenceRange})
                        </p>
                      </div>
                      <Button variant="outline" size="sm">View Patient</Button>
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
                <Input placeholder="Search lab results..." className="pl-9" />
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
              <FlaskConical className="h-5 w-5 text-primary" />
              All Lab Results
            </CardTitle>
            <CardDescription>{mockLabResults.length} results on file</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Test Name</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Ordered By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockLabResults.map((lab) => {
                  const patient = mockPatients.find((p) => p.id === lab.patientId);
                  return (
                    <TableRow key={lab.id}>
                      <TableCell className="font-medium">
                        {patient?.firstName} {patient?.lastName}
                      </TableCell>
                      <TableCell>{lab.testName}</TableCell>
                      <TableCell className="font-mono">
                        {lab.value} {lab.unit}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{lab.referenceRange}</TableCell>
                      <TableCell>{getStatusBadge(lab.status)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(lab.date), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{lab.orderedBy}</TableCell>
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
