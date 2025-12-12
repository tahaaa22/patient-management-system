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
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAuthStore } from '@/stores/authStore';
import { mockDashboardStats, mockNotifications, mockEncounters, mockPatients } from '@/data/mockData';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const stats = [
  {
    label: 'Total Patients',
    value: mockDashboardStats.totalPatients,
    icon: Users,
    change: '+12%',
    trend: 'up',
    color: 'text-primary',
    bgColor: 'bg-primary/10',
  },
  {
    label: 'Active Encounters',
    value: mockDashboardStats.activeEncounters,
    icon: Stethoscope,
    change: '+5%',
    trend: 'up',
    color: 'text-success',
    bgColor: 'bg-success/10',
  },
  {
    label: 'Pending Labs',
    value: mockDashboardStats.pendingLabs,
    icon: FlaskConical,
    change: '-3%',
    trend: 'down',
    color: 'text-warning',
    bgColor: 'bg-warning/10',
  },
  {
    label: 'Critical Alerts',
    value: mockDashboardStats.criticalAlerts,
    icon: AlertTriangle,
    change: '+1',
    trend: 'up',
    color: 'text-destructive',
    bgColor: 'bg-destructive/10',
  },
];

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

  const todayEncounters = mockEncounters.filter(
    (e) => e.status === 'scheduled' || e.status === 'in-progress'
  );

  const criticalNotifications = mockNotifications.filter((n) => n.type === 'critical');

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
        {stats.map((stat) => {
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
                          stat.trend === 'up' ? 'text-success' : 'text-destructive'
                        }
                      >
                        {stat.change}
                      </span>
                      <span className="text-muted-foreground">from last month</span>
                    </div>
                  </div>
                  <div className={`rounded-lg p-3 ${stat.bgColor}`}>
                    <Icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Today's Schedule */}
        <motion.div variants={item} className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  Today's Schedule
                </CardTitle>
                <CardDescription>
                  {mockDashboardStats.todayAppointments} appointments scheduled
                </CardDescription>
              </div>
              <Button variant="outline" size="sm">
                View All
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {todayEncounters.length > 0 ? (
                  todayEncounters.map((encounter) => {
                    const patient = mockPatients.find((p) => p.id === encounter.patientId);
                    return (
                      <div
                        key={encounter.id}
                        className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
                        onClick={() => navigate(`/patients/${encounter.patientId}`)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                            <span className="text-sm font-semibold text-primary">
                              {patient?.firstName.charAt(0)}{patient?.lastName.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium">
                              {patient?.firstName} {patient?.lastName}
                            </p>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {format(new Date(encounter.dateTime), 'h:mm a')}
                              <span>•</span>
                              <span className="capitalize">{encounter.type}</span>
                            </div>
                          </div>
                        </div>
                        <Badge
                          variant={
                            encounter.status === 'scheduled'
                              ? 'secondary'
                              : encounter.status === 'in-progress'
                              ? 'default'
                              : 'outline'
                          }
                        >
                          {encounter.status.replace('-', ' ')}
                        </Badge>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No scheduled appointments for today
                  </div>
                )}
              </div>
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
                  {mockDashboardStats.dataIssues} issues require attention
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
                  <span className="font-medium">94%</span>
                </div>
                <Progress value={94} className="h-2" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Valid Consents</span>
                  <span className="font-medium">87%</span>
                </div>
                <Progress value={87} className="h-2" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Audit Compliance</span>
                  <span className="font-medium">100%</span>
                </div>
                <Progress value={100} className="h-2" />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}

function getTimeOfDay(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}
