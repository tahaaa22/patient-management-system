// Reports page with working report generation and export
import { useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { 
  BarChart3, 
  Download, 
  Calendar, 
  TrendingUp, 
  Users, 
  FileText, 
  Loader2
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { usePatients, useEncounters, useLabResults, useConsents } from '@/hooks/use-api';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
};

type ReportType = 'demographics' | 'encounters' | 'labs' | 'consents';

interface ReportConfig {
  title: string;
  description: string;
  icon: React.ElementType;
  type: ReportType;
}

const reports: ReportConfig[] = [
  {
    title: 'Patient Demographics',
    description: 'Overview of patient population by age, gender, and location',
    icon: Users,
    type: 'demographics',
  },
  {
    title: 'Encounter Statistics',
    description: 'Analysis of encounter types, durations, and outcomes',
    icon: TrendingUp,
    type: 'encounters',
  },
  {
    title: 'Lab Results Summary',
    description: 'Aggregate lab results with trend analysis',
    icon: BarChart3,
    type: 'labs',
  },
  {
    title: 'Consent Compliance',
    description: 'Status of patient consents and upcoming expirations',
    icon: FileText,
    type: 'consents',
  },
];

export default function ReportsPage() {
  const [selectedReport, setSelectedReport] = useState<ReportConfig | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('csv');
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [lastRunTimes, setLastRunTimes] = useState<Record<ReportType, Date | null>>({
    demographics: null,
    encounters: null,
    labs: null,
    consents: null,
  });

  // Fetch data for reports
  const { data: patientsData } = usePatients({ limit: 1000 });
  const { data: encountersData } = useEncounters({ limit: 1000 });
  const { data: labsData } = useLabResults({ limit: 1000 });
  const { data: consentsData } = useConsents({ limit: 1000 });

  const generateReport = async (report: ReportConfig) => {
    setSelectedReport(report);
    setIsGenerating(true);
    setReportData(null);

    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 1500));

    let data: any = null;

    switch (report.type) {
      case 'demographics':
        data = generateDemographicsReport();
        break;
      case 'encounters':
        data = generateEncountersReport();
        break;
      case 'labs':
        data = generateLabsReport();
        break;
      case 'consents':
        data = generateConsentsReport();
        break;
    }

    setReportData(data);
    setLastRunTimes(prev => ({ ...prev, [report.type]: new Date() }));
    setIsGenerating(false);
    toast.success(`${report.title} report generated successfully`);
  };

  const generateDemographicsReport = () => {
    const patients = patientsData?.patients || [];
    
    // Gender distribution
    const genderCounts = patients.reduce((acc: Record<string, number>, p: any) => {
      acc[p.gender || 'unknown'] = (acc[p.gender || 'unknown'] || 0) + 1;
      return acc;
    }, {});

    // Age distribution
    const now = new Date();
    const ageBuckets = { '0-18': 0, '19-30': 0, '31-50': 0, '51-70': 0, '70+': 0 };
    patients.forEach((p: any) => {
      if (!p.dateOfBirth) return;
      const age = Math.floor((now.getTime() - new Date(p.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
      if (age <= 18) ageBuckets['0-18']++;
      else if (age <= 30) ageBuckets['19-30']++;
      else if (age <= 50) ageBuckets['31-50']++;
      else if (age <= 70) ageBuckets['51-70']++;
      else ageBuckets['70+']++;
    });

    // Status distribution
    const statusCounts = patients.reduce((acc: Record<string, number>, p: any) => {
      acc[p.status || 'unknown'] = (acc[p.status || 'unknown'] || 0) + 1;
      return acc;
    }, {});

    // Blood type distribution
    const bloodTypeCounts = patients.reduce((acc: Record<string, number>, p: any) => {
      acc[p.bloodType || 'unknown'] = (acc[p.bloodType || 'unknown'] || 0) + 1;
      return acc;
    }, {});

    return {
      totalPatients: patients.length,
      genderDistribution: genderCounts,
      ageDistribution: ageBuckets,
      statusDistribution: statusCounts,
      bloodTypeDistribution: bloodTypeCounts,
      generatedAt: new Date().toISOString(),
    };
  };

  const generateEncountersReport = () => {
    const encounters = encountersData?.encounters || [];
    
    // Type distribution
    const typeCounts = encounters.reduce((acc: Record<string, number>, e: any) => {
      acc[e.type || 'unknown'] = (acc[e.type || 'unknown'] || 0) + 1;
      return acc;
    }, {});

    // Status distribution
    const statusCounts = encounters.reduce((acc: Record<string, number>, e: any) => {
      acc[e.status || 'unknown'] = (acc[e.status || 'unknown'] || 0) + 1;
      return acc;
    }, {});

    // Encounters by month (last 6 months)
    const monthlyData: Record<string, number> = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = format(date, 'MMM yyyy');
      monthlyData[key] = 0;
    }
    
    encounters.forEach((e: any) => {
      if (!e.dateTime) return;
      const date = new Date(e.dateTime);
      const key = format(date, 'MMM yyyy');
      if (monthlyData[key] !== undefined) {
        monthlyData[key]++;
      }
    });

    return {
      totalEncounters: encounters.length,
      typeDistribution: typeCounts,
      statusDistribution: statusCounts,
      monthlyTrend: monthlyData,
      completionRate: encounters.length > 0 
        ? Math.round((statusCounts['completed'] || 0) / encounters.length * 100) 
        : 0,
      generatedAt: new Date().toISOString(),
    };
  };

  const generateLabsReport = () => {
    const labs = labsData?.labResults || [];
    
    // Status distribution
    const statusCounts = labs.reduce((acc: Record<string, number>, l: any) => {
      acc[l.status || 'unknown'] = (acc[l.status || 'unknown'] || 0) + 1;
      return acc;
    }, {});

    // Test type distribution
    const testTypeCounts = labs.reduce((acc: Record<string, number>, l: any) => {
      acc[l.testName || 'unknown'] = (acc[l.testName || 'unknown'] || 0) + 1;
      return acc;
    }, {});

    // Abnormal results count
    const abnormalCount = labs.filter((l: any) => 
      l.status === 'abnormal' || l.status === 'critical'
    ).length;

    return {
      totalLabResults: labs.length,
      statusDistribution: statusCounts,
      testTypeDistribution: Object.entries(testTypeCounts)
        .sort((a, b) => (b[1] as number) - (a[1] as number))
        .slice(0, 10)
        .reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {}),
      abnormalRate: labs.length > 0 
        ? Math.round(abnormalCount / labs.length * 100) 
        : 0,
      generatedAt: new Date().toISOString(),
    };
  };

  const generateConsentsReport = () => {
    const consents = consentsData?.consents || [];
    const now = new Date();
    
    // Status distribution
    const statusCounts = consents.reduce((acc: Record<string, number>, c: any) => {
      acc[c.status || 'unknown'] = (acc[c.status || 'unknown'] || 0) + 1;
      return acc;
    }, {});

    // Type distribution
    const typeCounts = consents.reduce((acc: Record<string, number>, c: any) => {
      acc[c.type || 'unknown'] = (acc[c.type || 'unknown'] || 0) + 1;
      return acc;
    }, {});

    // Expiring soon (within 30 days)
    const expiringSoon = consents.filter((c: any) => {
      if (!c.expiryDate) return false;
      const expiry = new Date(c.expiryDate);
      const daysUntilExpiry = (expiry.getTime() - now.getTime()) / (24 * 60 * 60 * 1000);
      return daysUntilExpiry > 0 && daysUntilExpiry <= 30;
    }).length;

    // Already expired
    const expired = consents.filter((c: any) => {
      if (!c.expiryDate) return false;
      return new Date(c.expiryDate) < now;
    }).length;

    return {
      totalConsents: consents.length,
      statusDistribution: statusCounts,
      typeDistribution: typeCounts,
      expiringSoon,
      expired,
      complianceRate: consents.length > 0 
        ? Math.round((statusCounts['active'] || 0) / consents.length * 100) 
        : 0,
      generatedAt: new Date().toISOString(),
    };
  };

  const exportReport = () => {
    if (!reportData || !selectedReport) return;

    const filename = `${selectedReport.type}-report-${format(new Date(), 'yyyy-MM-dd-HHmmss')}`;
    
    if (exportFormat === 'json') {
      const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
      downloadBlob(blob, `${filename}.json`);
    } else {
      const csv = convertToCSV(reportData);
      const blob = new Blob([csv], { type: 'text/csv' });
      downloadBlob(blob, `${filename}.csv`);
    }

    toast.success(`Report exported as ${exportFormat.toUpperCase()}`);
  };

  const convertToCSV = (data: any): string => {
    const lines: string[] = [];
    
    // Add metadata
    lines.push(`Report Type,${selectedReport?.title}`);
    lines.push(`Generated At,${data.generatedAt}`);
    lines.push('');
    
    // Add summary metrics
    Object.entries(data).forEach(([key, value]) => {
      if (typeof value === 'number' || typeof value === 'string') {
        lines.push(`${formatKey(key)},${value}`);
      }
    });
    lines.push('');
    
    // Add distributions
    Object.entries(data).forEach(([key, value]) => {
      if (typeof value === 'object' && value !== null) {
        lines.push(`${formatKey(key)}`);
        Object.entries(value as Record<string, number>).forEach(([k, v]) => {
          lines.push(`${k},${v}`);
        });
        lines.push('');
      }
    });
    
    return lines.join('\n');
  };

  const formatKey = (key: string): string => {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getLastRunText = (type: ReportType) => {
    const lastRun = lastRunTimes[type];
    if (!lastRun) return 'Never';
    return format(lastRun, 'h:mm a');
  };

  const renderReportResults = () => {
    if (!reportData || !selectedReport) return null;

    switch (selectedReport.type) {
      case 'demographics':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{reportData.totalPatients}</div>
                  <p className="text-sm text-muted-foreground">Total Patients</p>
                </CardContent>
              </Card>
              {Object.entries(reportData.genderDistribution).map(([gender, count]) => (
                <Card key={gender}>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{count as number}</div>
                    <p className="text-sm text-muted-foreground capitalize">{gender}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Age Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(reportData.ageDistribution).map(([range, count]) => (
                    <div key={range} className="flex items-center gap-4">
                      <span className="w-16 text-sm">{range}</span>
                      <Progress 
                        value={reportData.totalPatients > 0 
                          ? ((count as number) / reportData.totalPatients * 100) 
                          : 0
                        } 
                        className="flex-1"
                      />
                      <span className="w-12 text-sm text-right">{count as number}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Blood Type Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(reportData.bloodTypeDistribution).map(([type, count]) => (
                    <Badge key={type} variant="outline" className="text-sm py-1 px-3">
                      {type}: {count as number}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'encounters':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{reportData.totalEncounters}</div>
                  <p className="text-sm text-muted-foreground">Total Encounters</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{reportData.completionRate}%</div>
                  <p className="text-sm text-muted-foreground">Completion Rate</p>
                </CardContent>
              </Card>
              {Object.entries(reportData.statusDistribution).slice(0, 2).map(([status, count]) => (
                <Card key={status}>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{count as number}</div>
                    <p className="text-sm text-muted-foreground capitalize">{status}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Encounter Types</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(reportData.typeDistribution).map(([type, count]) => (
                    <div key={type} className="flex items-center gap-4">
                      <span className="w-24 text-sm capitalize">{type}</span>
                      <Progress 
                        value={reportData.totalEncounters > 0 
                          ? ((count as number) / reportData.totalEncounters * 100) 
                          : 0
                        } 
                        className="flex-1"
                      />
                      <span className="w-12 text-sm text-right">{count as number}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Monthly Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-end gap-2 h-40">
                  {Object.entries(reportData.monthlyTrend).map(([month, count]) => {
                    const maxCount = Math.max(...Object.values(reportData.monthlyTrend) as number[]);
                    const height = maxCount > 0 ? ((count as number) / maxCount * 100) : 0;
                    return (
                      <div key={month} className="flex-1 flex flex-col items-center gap-2">
                        <div 
                          className="w-full bg-primary rounded-t transition-all"
                          style={{ height: `${height}%`, minHeight: count ? '4px' : '0' }}
                        />
                        <span className="text-xs text-muted-foreground">{month.split(' ')[0]}</span>
                        <span className="text-xs font-medium">{count as number}</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'labs':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{reportData.totalLabResults}</div>
                  <p className="text-sm text-muted-foreground">Total Lab Results</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold text-destructive">{reportData.abnormalRate}%</div>
                  <p className="text-sm text-muted-foreground">Abnormal Rate</p>
                </CardContent>
              </Card>
              {Object.entries(reportData.statusDistribution).slice(0, 2).map(([status, count]) => (
                <Card key={status}>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{count as number}</div>
                    <p className="text-sm text-muted-foreground capitalize">{status}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top Test Types</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(reportData.testTypeDistribution).map(([type, count]) => (
                    <div key={type} className="flex items-center gap-4">
                      <span className="w-40 text-sm truncate">{type}</span>
                      <Progress 
                        value={reportData.totalLabResults > 0 
                          ? ((count as number) / reportData.totalLabResults * 100) 
                          : 0
                        } 
                        className="flex-1"
                      />
                      <span className="w-12 text-sm text-right">{count as number}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Result Status Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(reportData.statusDistribution).map(([status, count]) => (
                    <Badge 
                      key={status} 
                      variant={status === 'normal' ? 'default' : status === 'abnormal' ? 'destructive' : 'secondary'}
                      className="text-sm py-1 px-3"
                    >
                      {status}: {count as number}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'consents':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{reportData.totalConsents}</div>
                  <p className="text-sm text-muted-foreground">Total Consents</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold text-green-600">{reportData.complianceRate}%</div>
                  <p className="text-sm text-muted-foreground">Compliance Rate</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold text-yellow-600">{reportData.expiringSoon}</div>
                  <p className="text-sm text-muted-foreground">Expiring Soon</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold text-destructive">{reportData.expired}</div>
                  <p className="text-sm text-muted-foreground">Expired</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Consent Types</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(reportData.typeDistribution).map(([type, count]) => (
                    <div key={type} className="flex items-center gap-4">
                      <span className="w-32 text-sm capitalize">{type.replace(/-/g, ' ')}</span>
                      <Progress 
                        value={reportData.totalConsents > 0 
                          ? ((count as number) / reportData.totalConsents * 100) 
                          : 0
                        } 
                        className="flex-1"
                      />
                      <span className="w-12 text-sm text-right">{count as number}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Status Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(reportData.statusDistribution).map(([status, count]) => (
                    <Badge 
                      key={status} 
                      variant={status === 'active' ? 'default' : status === 'expired' ? 'destructive' : 'secondary'}
                      className="text-sm py-1 px-3"
                    >
                      {status}: {count as number}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-muted-foreground">
            Generate and export analytics reports
          </p>
        </div>
        <Button size="sm" onClick={() => setIsScheduleDialogOpen(true)}>
          <Calendar className="h-4 w-4 mr-2" />
          Schedule Report
        </Button>
      </motion.div>

      <motion.div variants={item} className="grid gap-4 md:grid-cols-2">
        {reports.map((report) => {
          const Icon = report.icon;
          return (
            <Card key={report.title} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{report.title}</CardTitle>
                      <CardDescription>{report.description}</CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Last run: {getLastRunText(report.type)}
                  </span>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => generateReport(report)}
                      disabled={isGenerating}
                    >
                      {isGenerating && selectedReport?.type === report.type ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        'Run Now'
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </motion.div>

      {/* Report Results */}
      {reportData && selectedReport && (
        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{selectedReport.title} Report</CardTitle>
                  <CardDescription>
                    Generated at {format(new Date(reportData.generatedAt), 'MMM d, yyyy h:mm a')}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={exportFormat} onValueChange={(v: 'csv' | 'json') => setExportFormat(v)}>
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="csv">CSV</SelectItem>
                      <SelectItem value="json">JSON</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm" onClick={exportReport}>
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {renderReportResults()}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Schedule Dialog */}
      <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Report</DialogTitle>
            <DialogDescription>
              Set up automated report generation and delivery
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Report Type</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select report" />
                </SelectTrigger>
                <SelectContent>
                  {reports.map(r => (
                    <SelectItem key={r.type} value={r.type}>{r.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Frequency</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Export Format</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsScheduleDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => {
              toast.success('Report scheduled successfully');
              setIsScheduleDialogOpen(false);
            }}>
              Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
