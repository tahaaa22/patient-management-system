// QMS Data Quality Management page
import { useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  ClipboardList,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Wand2,
  RefreshCw,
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
import { mockDataIssues } from '@/data/mockData';
import type { DataIssue } from '@/types';
import { useToast } from '@/hooks/use-toast';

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
  const [issues, setIssues] = useState<DataIssue[]>(mockDataIssues);
  const [selectedIssue, setSelectedIssue] = useState<DataIssue | null>(null);
  const [isFixModalOpen, setIsFixModalOpen] = useState(false);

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

  const confirmFix = () => {
    if (selectedIssue) {
      setIssues((prev) =>
        prev.map((i) =>
          i.id === selectedIssue.id
            ? { ...i, status: 'resolved' as const, resolvedAt: new Date().toISOString() }
            : i
        )
      );
      toast({
        title: 'Issue Resolved',
        description: `Data quality issue for ${selectedIssue.patientName} has been resolved.`,
      });
    }
    setIsFixModalOpen(false);
    setSelectedIssue(null);
  };

  const dataQualityScore = Math.round(
    ((issues.length - openIssues.length) / Math.max(issues.length, 1)) * 100
  );

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Data Quality Management</h1>
          <p className="text-muted-foreground">
            Monitor and resolve data quality issues across patient records
          </p>
        </div>
        <Button size="sm" variant="outline">
          <RefreshCw className="h-4 w-4 mr-2" />
          Run Scan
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
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Resolved Today</p>
                <p className="text-3xl font-bold">{resolvedIssues.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-success/10 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-success" />
              </div>
            </div>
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
                      <Button size="sm" variant="outline">
                        Review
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
            <Button variant="outline" onClick={() => setIsFixModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={confirmFix}>
              <CheckCircle className="h-4 w-4 mr-2" />
              Approve Fix
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
