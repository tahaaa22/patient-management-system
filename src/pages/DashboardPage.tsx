// Dashboard page with stats, charts, and activity overview
import { motion } from 'framer-motion';
import {
  Users,
  Stethoscope,
  FlaskConical,
  AlertTriangle,
  Calendar,
  ClipboardList,
  TrendingUp,
  ArrowUpRight,
  Clock,
  Loader2,
  FileText,
  Activity,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/stores/authStore';
import { useDashboardStats, usePatients, useEncounters, useLabResults, useConsents, useAuditLogs } from '@/hooks/use-api';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function DashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  // Fetch dashboard data
  const { data: dashboardStats, isLoading: statsLoading } = useDashboardStats();
  const { data: patientsData, isLoading: patientsLoading } = usePatients({ limit: 100 });
  const { data: encountersData, isLoading: encountersLoading } = useEncounters({ limit: 20 });
  const { data: labsData, isLoading: labsLoading } = useLabResults({ limit: 50 });
  const { data: consentsData, isLoading: consentsLoading } = useConsents({ limit: 100 });
  const { data: auditData, isLoading: auditLoading } = useAuditLogs({ limit: 10 });

  // Get today's encounters
  const todayEncounters = encountersData?.encounters?.filter((enc: any) => {
    const encDate = new Date(enc.dateTime || enc.date_time);
    const today = new Date();
    return encDate.toDateString() === today.toDateString();
  }) || [];

  // Get recent/upcoming encounters (scheduled or in-progress)
  const activeEncounters = encountersData?.encounters?.filter((enc: any) => 
    enc.status === 'scheduled' || enc.status === 'in-progress'
  ) || [];

  // Get critical/abnormal lab results
  const criticalLabs = labsData?.labResults?.filter((lab: any) => 
    lab.status === 'critical' || lab.status === 'abnormal'
  ) || [];

  // Get pending labs
  const pendingLabs = labsData?.labResults?.filter((lab: any) => 
    lab.status === 'pending'
  ) || [];

  // Calculate data quality metrics
  const patients = patientsData?.patients || [];
  const totalPatients = patients.length;
  
  // Check for missing data
  const patientsWithMissingData = patients.filter((p: any) => 
    !p.phone || !p.email || !p.bloodType || !p.nationalId || !p.address
  );
  const dataCompleteness = totalPatients > 0 
    ? Math.round(((totalPatients - patientsWithMissingData.length) / totalPatients) * 100)
    : 100;

  // Check consent status
  const consents = consentsData?.consents || [];
  const activeConsents = consents.filter((c: any) => c.status === 'active');
  const expiredConsents = consents.filter((c: any) => {
    if (!c.expiryDate) return false;
    return new Date(c.expiryDate) < new Date();
  });
  const validConsentsPercent = consents.length > 0
    ? Math.round(((consents.length - expiredConsents.length) / consents.length) * 100)
    : 100;

  const stats = [
    {
      label: 'Total Patients',
      value: dashboardStats?.totalPatients || patientsData?.total || 0,
      icon: Users,
      change: `${patientsWithMissingData.length} incomplete`,
      trend: patientsWithMissingData.length > 0 ? 'down' : 'up',
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      label: 'Active Encounters',
      value: dashboardStats?.activeEncounters || activeEncounters.length,
      icon: Stethoscope,
      change: `${todayEncounters.length} today`,
      trend: 'up',
      color: 'text-success',
      bgColor: 'bg-success/10',
    },
    {
      label: 'Pending Labs',
      value: pendingLabs.length,
      icon: FlaskConical,
      change: `${criticalLabs.length} critical`,
      trend: criticalLabs.length > 0 ? 'up' : 'down',
      color: 'text-warning',
      bgColor: 'bg-warning/10',
    },
    {
      label: 'Critical Alerts',
      value: criticalLabs.length + expiredConsents.length,
      icon: AlertTriangle,
      change: `${expiredConsents.length} expired consents`,
      trend: (criticalLabs.length + expiredConsents.length) > 0 ? 'up' : 'down',
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
    },
  ];

  // Build critical notifications from real data
  const criticalNotifications = [
    ...criticalLabs.slice(0, 3).map((lab: any) => ({
      id: `lab-${lab.id}`,
      title: `Critical Lab Result: ${lab.testName || lab.test_name}`,
      message: `Patient ${lab.patientName || 'Unknown'} - ${lab.result} ${lab.unit || ''}`,
      createdAt: lab.resultDate || lab.result_date || new Date().toISOString(),
      type: 'lab',
    })),
    ...expiredConsents.slice(0, 2).map((consent: any) => ({
      id: `consent-${consent.id}`,
      title: `Expired Consent: ${consent.consentType || consent.consent_type}`,
      message: `Patient ${consent.patientName || 'Unknown'} - Expired ${consent.expiryDate ? format(new Date(consent.expiryDate), 'MMM d, yyyy') : ''}`,
      createdAt: consent.expiryDate || new Date().toISOString(),
      type: 'consent',
    })),
  ];

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Page Header */}
      <motion.div variants={item} className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-foreground">
          Good {getTimeOfDay()}, {user?.firstName}
        </h1>
        <p className="text-muted-foreground">
          Here's what's happening with your patients today.
        </p>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        variants={item}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {statsLoading ? (
          // Loading skeletons
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-24 w-full" />
              </CardContent>
            </Card>
          ))
        ) : (
          stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label} className="relative overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-muted-foreground">
                        {stat.label}
                      </p>
                      <p className="text-3xl font-bold">{stat.value}</p>
                      <div className="flex items-center gap-1 text-xs">
                        <span
                          className={
                            stat.trend === 'up' && stat.label !== 'Critical Alerts' ? 'text-success' : 'text-warning'
                          }
                        >
                          {stat.change}
                        </span>
                      </div>
                    </div>
                    <div className={`rounded-lg p-3 ${stat.bgColor}`}>
                      <Icon className={`h-5 w-5 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Today's Schedule / Recent Encounters */}
        <motion.div variants={item} className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  Recent Encounters
                </CardTitle>
                <CardDescription>
                  {activeEncounters.length} active, {todayEncounters.length} today
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => navigate('/encounters')}>
                View All
              </Button>
            </CardHeader>
            <CardContent>
              {encountersLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : activeEncounters.length > 0 ? (
                <div className="space-y-3">
                  {activeEncounters.slice(0, 5).map((encounter: any) => (
                    <div
                      key={encounter.id}
                      className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => navigate(`/encounters/${encounter.id}`)}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                          encounter.status === 'in-progress' ? 'bg-success/10' : 'bg-primary/10'
                        }`}>
                          <Stethoscope className={`h-5 w-5 ${
                            encounter.status === 'in-progress' ? 'text-success' : 'text-primary'
                          }`} />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{encounter.patientName || 'Unknown Patient'}</p>
                          <p className="text-xs text-muted-foreground">
                            {encounter.encounterType || encounter.encounter_type} • {encounter.department}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={encounter.status === 'in-progress' ? 'default' : 'outline'} className="capitalize">
                          {encounter.status}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          {format(new Date(encounter.dateTime || encounter.date_time), 'MMM d, h:mm a')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mb-2 opacity-50" />
                  <p>No active encounters</p>
                  <Button variant="link" size="sm" onClick={() => navigate('/encounters')}>
                    View all encounters
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Critical Alerts */}
        <motion.div variants={item}>
          <Card className="border-destructive/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" />
                Critical Alerts
              </CardTitle>
              <CardDescription>Requires immediate attention</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {criticalNotifications.length > 0 ? (
                  criticalNotifications.map((notification) => (
                    <div
                      key={notification.id}
                      className="p-4 rounded-lg bg-destructive/5 border border-destructive/10"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 h-2 w-2 rounded-full bg-destructive animate-pulse" />
                        <div className="flex-1 space-y-1">
                          <p className="font-medium text-sm">{notification.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {notification.message}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(notification.createdAt), 'MMM d, h:mm a')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-muted-foreground text-sm">
                    No critical alerts
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Quick Actions & Data Quality */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Quick Actions */}
        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Frequently used operations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <Button
                  variant="outline"
                  className="h-auto py-4 flex-col gap-2"
                  onClick={() => navigate('/patients')}
                >
                  <Users className="h-5 w-5 text-primary" />
                  <span className="text-sm">New Patient</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-auto py-4 flex-col gap-2"
                  onClick={() => navigate('/encounters')}
                >
                  <Stethoscope className="h-5 w-5 text-success" />
                  <span className="text-sm">New Encounter</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-auto py-4 flex-col gap-2"
                  onClick={() => navigate('/labs')}
                >
                  <FlaskConical className="h-5 w-5 text-warning" />
                  <span className="text-sm">Lab Results</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-auto py-4 flex-col gap-2"
                  onClick={() => navigate('/reports')}
                >
                  <TrendingUp className="h-5 w-5 text-info" />
                  <span className="text-sm">Reports</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Data Quality Overview */}
        <motion.div variants={item}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardList className="h-5 w-5 text-primary" />
                  Data Quality
                </CardTitle>
                <CardDescription>
                  {patientsWithMissingData.length + expiredConsents.length} issues require attention
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/qms')}>
                View All
                <ArrowUpRight className="ml-1 h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Data Completeness</span>
                  <span className={`font-medium ${dataCompleteness < 80 ? 'text-destructive' : dataCompleteness < 95 ? 'text-warning' : 'text-success'}`}>
                    {dataCompleteness}%
                  </span>
                </div>
                <Progress value={dataCompleteness} className={`h-2 ${dataCompleteness < 80 ? '[&>div]:bg-destructive' : dataCompleteness < 95 ? '[&>div]:bg-warning' : ''}`} />
                {patientsWithMissingData.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {patientsWithMissingData.length} patient(s) with incomplete data
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Valid Consents</span>
                  <span className={`font-medium ${validConsentsPercent < 80 ? 'text-destructive' : validConsentsPercent < 95 ? 'text-warning' : 'text-success'}`}>
                    {validConsentsPercent}%
                  </span>
                </div>
                <Progress value={validConsentsPercent} className={`h-2 ${validConsentsPercent < 80 ? '[&>div]:bg-destructive' : validConsentsPercent < 95 ? '[&>div]:bg-warning' : ''}`} />
                {expiredConsents.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {expiredConsents.length} expired consent(s)
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total Records</span>
                  <span className="font-medium">{totalPatients} patients</span>
                </div>
                <div className="flex gap-2 text-xs">
                  <Badge variant="outline">{consents.length} consents</Badge>
                  <Badge variant="outline">{encountersData?.encounters?.length || 0} encounters</Badge>
                  <Badge variant="outline">{labsData?.labResults?.length || 0} labs</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Recent Activity */}
      <motion.div variants={item}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Recent Activity
              </CardTitle>
              <CardDescription>Latest system activities</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/audit')}>
              View Audit Log
              <ArrowUpRight className="ml-1 h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            {auditLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : auditData?.logs && auditData.logs.length > 0 ? (
              <div className="space-y-3">
                {auditData.logs.slice(0, 5).map((log: any) => (
                  <div key={log.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50">
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                      log.action?.includes('CREATE') ? 'bg-success/10' :
                      log.action?.includes('UPDATE') ? 'bg-primary/10' :
                      log.action?.includes('DELETE') ? 'bg-destructive/10' : 'bg-muted'
                    }`}>
                      <FileText className={`h-4 w-4 ${
                        log.action?.includes('CREATE') ? 'text-success' :
                        log.action?.includes('UPDATE') ? 'text-primary' :
                        log.action?.includes('DELETE') ? 'text-destructive' : 'text-muted-foreground'
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {log.action?.replace(/_/g, ' ')} - {log.resourceType || log.resource_type}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {log.userName || log.user_name || 'System'} • {format(new Date(log.timestamp), 'MMM d, h:mm a')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-muted-foreground text-sm">
                No recent activity
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}

function getTimeOfDay(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}
