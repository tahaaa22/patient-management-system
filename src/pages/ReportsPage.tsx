// Reports page placeholder
import { motion } from 'framer-motion';
import { BarChart3, Download, Calendar, TrendingUp, Users, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
};

const reports = [
  {
    title: 'Patient Demographics',
    description: 'Overview of patient population by age, gender, and location',
    icon: Users,
    lastRun: '2 hours ago',
  },
  {
    title: 'Encounter Statistics',
    description: 'Analysis of encounter types, durations, and outcomes',
    icon: TrendingUp,
    lastRun: '1 day ago',
  },
  {
    title: 'Lab Results Summary',
    description: 'Aggregate lab results with trend analysis',
    icon: BarChart3,
    lastRun: '3 hours ago',
  },
  {
    title: 'Consent Compliance',
    description: 'Status of patient consents and upcoming expirations',
    icon: FileText,
    lastRun: '6 hours ago',
  },
];

export default function ReportsPage() {
  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-muted-foreground">
            Generate and export analytics reports
          </p>
        </div>
        <Button size="sm">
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
                    Last run: {report.lastRun}
                  </span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                      Run Now
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </motion.div>
    </motion.div>
  );
}
