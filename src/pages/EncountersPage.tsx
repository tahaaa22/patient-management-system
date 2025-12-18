// Encounters list page
import { useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Stethoscope, Plus, Search, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { usePatients, useEncounters, useCreateEncounter } from '@/hooks/use-api';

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
  const [searchQuery, setSearchQuery] = useState('');
  const [isEncounterDialogOpen, setIsEncounterDialogOpen] = useState(false);
  const [encounterForm, setEncounterForm] = useState({
    patientId: '',
    dateTime: new Date().toISOString().slice(0, 16),
    type: 'routine' as 'routine' | 'emergency' | 'follow-up' | 'initial' | 'procedure',
    status: 'scheduled' as 'scheduled' | 'in-progress' | 'completed' | 'cancelled',
    notes: '',
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  const { data: patientsData } = usePatients({ limit: 1000 });
  const { data: encountersData, isLoading } = useEncounters({ page: currentPage, limit: itemsPerPage });
  const createEncounterMutation = useCreateEncounter();
  const patients = patientsData?.patients || [];
  const encounters = encountersData?.encounters || [];

  const filteredEncounters = encounters.filter(encounter =>
    searchQuery === '' ||
    encounter.patientName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    encounter.patientNationalId?.includes(searchQuery) ||
    encounter.type?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
        <Button size="sm" onClick={() => setIsEncounterDialogOpen(true)}>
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
                <Input 
                  placeholder="Search encounters..." 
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
            <CardTitle>Recent Encounters</CardTitle>
            <CardDescription>
              {filteredEncounters.length} encounter{filteredEncounters.length !== 1 ? 's' : ''} found
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : filteredEncounters.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Stethoscope className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">No Encounters Found</p>
                <p className="text-sm">Create your first encounter to get started</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredEncounters.map((encounter) => (
                  <div
                    key={encounter.id}
                    className="flex items-start justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer w-full"
                    onClick={() => navigate(`/encounters/${encounter.id}`)}
                  >
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="font-medium text-base">{encounter.patientName}</h3>
                        <Badge variant="outline" className="text-xs">
                          {encounter.patientNationalId}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                        <span className="capitalize font-medium">{encounter.type}</span>
                        <span>•</span>
                        <span>{format(new Date(encounter.dateTime), 'MMM dd, yyyy HH:mm')}</span>
                        <span>•</span>
                        <span>Dr. {encounter.clinicianName}</span>
                      </div>
                      {encounter.notes && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {encounter.notes}
                        </p>
                      )}
                    </div>
                    <Badge variant={getStatusColor(encounter.status)} className="ml-4 shrink-0">
                      {encounter.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Pagination Controls */}
        {!isLoading && filteredEncounters.length > 0 && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  Showing {Math.min((currentPage - 1) * itemsPerPage + 1, encountersData?.total || 0)} to {Math.min(currentPage * itemsPerPage, encountersData?.total || 0)} of {encountersData?.total || 0} encounters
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
                    {Array.from({ length: Math.ceil((encountersData?.total || 0) / itemsPerPage) }, (_, i) => i + 1)
                      .filter(page => {
                        const totalPages = Math.ceil((encountersData?.total || 0) / itemsPerPage);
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
                    disabled={currentPage >= Math.ceil((encountersData?.total || 0) / itemsPerPage)}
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

      {/* Add Encounter Dialog */}
      <Dialog open={isEncounterDialogOpen} onOpenChange={setIsEncounterDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Encounter</DialogTitle>
            <DialogDescription>
              Create a new clinical encounter for a patient
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={async (e) => {
            e.preventDefault();
            if (!encounterForm.patientId) {
              toast.error('Please select a patient');
              return;
            }
            try {
              await createEncounterMutation.mutateAsync({
                patientId: encounterForm.patientId,
                data: {
                  dateTime: encounterForm.dateTime,
                  type: encounterForm.type,
                  status: encounterForm.status,
                  notes: encounterForm.notes,
                },
              });
              toast.success('Encounter created successfully');
              setIsEncounterDialogOpen(false);
              setEncounterForm({
                patientId: '',
                dateTime: new Date().toISOString().slice(0, 16),
                type: 'routine',
                status: 'scheduled',
                notes: '',
              });
            } catch (error: any) {
              toast.error(error.response?.data?.error || 'Failed to create encounter');
            }
          }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="patientId">Patient *</Label>
              <Select
                value={encounterForm.patientId}
                onValueChange={(value) => setEncounterForm({ ...encounterForm, patientId: value })}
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
                <Label htmlFor="dateTime">Date & Time *</Label>
                <Input
                  id="dateTime"
                  type="datetime-local"
                  value={encounterForm.dateTime}
                  onChange={(e) => setEncounterForm({ ...encounterForm, dateTime: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Type *</Label>
                <Select
                  value={encounterForm.type}
                  onValueChange={(value: any) => setEncounterForm({ ...encounterForm, type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="routine">Routine</SelectItem>
                    <SelectItem value="emergency">Emergency</SelectItem>
                    <SelectItem value="follow-up">Follow-up</SelectItem>
                    <SelectItem value="initial">Initial</SelectItem>
                    <SelectItem value="procedure">Procedure</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status *</Label>
              <Select
                value={encounterForm.status}
                onValueChange={(value: any) => setEncounterForm({ ...encounterForm, status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Clinical Notes</Label>
              <Textarea
                id="notes"
                value={encounterForm.notes}
                onChange={(e) => setEncounterForm({ ...encounterForm, notes: e.target.value })}
                placeholder="Enter clinical notes, observations, and treatment details..."
                rows={5}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEncounterDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createEncounterMutation.isPending}>
                {createEncounterMutation.isPending ? 'Creating...' : 'Create Encounter'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
