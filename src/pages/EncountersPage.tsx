// Encounters list page
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Stethoscope, Plus, Search, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { mockEncounters, mockPatients } from '@/data/mockData';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
};

export default function EncountersPage() {
  const navigate = useNavigate();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'default';
      case 'scheduled':
        return 'secondary';
      case 'in-progress':
        return 'outline';
      case 'cancelled':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Encounters</h1>
          <p className="text-muted-foreground">Manage patient visits and clinical encounters</p>
        </div>
        <Button size="sm">
          <Plus className="h-4 w-4 mr-2" />
          New Encounter
        </Button>
      </motion.div>

      <motion.div variants={item}>
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search encounters..." className="pl-9" />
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
            <CardTitle>Recent Encounters</CardTitle>
            <CardDescription>{mockEncounters.length} total encounters</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockEncounters.map((encounter) => {
                const patient = mockPatients.find((p) => p.id === encounter.patientId);
                return (
                  <div
                    key={encounter.id}
                    className="p-4 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/patients/${encounter.patientId}`)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                          <Stethoscope className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium capitalize">{encounter.type} Visit</h4>
                            <Badge variant={getStatusColor(encounter.status) as 'default' | 'secondary' | 'destructive' | 'outline'}>
                              {encounter.status.replace('-', ' ')}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {patient?.firstName} {patient?.lastName} • {encounter.clinicianName}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(encounter.dateTime), 'MMM d, yyyy h:mm a')}
                          </p>
                          {encounter.notes && (
                            <p className="text-sm mt-2 line-clamp-2 text-muted-foreground">
                              {encounter.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
