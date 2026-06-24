import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { quizSubmissionsApi, classificationsApi } from '@/db/api';
import { QUADRANT_INFO } from '@/lib/constants/quadrants';
import { CheckCircle, XCircle, Clock, User, Target } from 'lucide-react';
import type { QuizSubmission, QuadrantType } from '@/types';

export default function JEEQuizManagement() {
  const [submissions, setSubmissions] = useState<QuizSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadSubmissions();
  }, []);

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      const data = await quizSubmissionsApi.getAll();
      setSubmissions(data);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAssignQuadrant = async (submissionId: string, userId: string, quadrant: QuadrantType) => {
    try {
      setProcessing(submissionId);
      
      // Assign quadrant (this will automatically trigger verification badge via database trigger)
      await classificationsApi.create(userId, quadrant, 0, null);

      // Approve the submission
      await quizSubmissionsApi.updateStatus(submissionId, 'approved');

      toast({
        title: 'Success',
        description: `Quadrant assigned and verification badge granted!`
      });

      loadSubmissions();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (submissionId: string) => {
    try {
      setProcessing(submissionId);
      await quizSubmissionsApi.updateStatus(submissionId, 'rejected');
      toast({
        title: 'Submission Rejected',
        description: 'The quiz submission has been rejected'
      });
      loadSubmissions();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setProcessing(null);
    }
  };

  const pendingSubmissions = submissions.filter(s => s.status === 'pending');
  const approvedSubmissions = submissions.filter(s => s.status === 'approved');
  const rejectedSubmissions = submissions.filter(s => s.status === 'rejected');

  const SubmissionCard = ({ submission }: { submission: QuizSubmission }) => (
    <Card key={submission.id} className="relative group overflow-hidden border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-xl">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <CardHeader className="relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">{submission.profile?.username || 'Unknown User'}</CardTitle>
              <CardDescription>
                Submitted {new Date(submission.created_at).toLocaleDateString()}
              </CardDescription>
            </div>
          </div>
          <Badge variant={
            submission.status === 'approved' ? 'default' :
            submission.status === 'rejected' ? 'destructive' :
            'secondary'
          } className="gap-1">
            {submission.status === 'approved' && <CheckCircle className="h-3 w-3" />}
            {submission.status === 'rejected' && <XCircle className="h-3 w-3" />}
            {submission.status === 'pending' && <Clock className="h-3 w-3" />}
            {submission.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 relative">
        <div className="space-y-3">
          <h4 className="font-semibold text-sm text-muted-foreground">Responses:</h4>
          <ScrollArea className="h-[200px] w-full rounded-md border p-4">
            <div className="space-y-3">
              {submission.responses && Object.entries(submission.responses).map(([key, value]) => (
                <div key={key} className="space-y-1">
                  <p className="text-sm font-medium">Q{key}:</p>
                  <p className="text-sm text-muted-foreground pl-4">{String(value)}</p>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        {submission.status === 'pending' && (
          <div className="flex items-center gap-3 pt-4 border-t">
            <div className="flex-1">
              <Select
                onValueChange={(value) => handleAssignQuadrant(submission.id, submission.user_id, value as QuadrantType)}
                disabled={processing === submission.id}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Assign Quadrant" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(QUADRANT_INFO).map(([key, info]) => (
                    <SelectItem key={key} value={key}>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: info.color }}
                        />
                        {info.fullName}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="destructive"
              onClick={() => handleReject(submission.id)}
              disabled={processing === submission.id}
            >
              Reject
            </Button>
          </div>
        )}

        {submission.status === 'approved' && submission.classification && (
          <div className="flex items-center gap-2 pt-4 border-t">
            <Target className="h-4 w-4" />
            <span className="text-sm font-medium">Assigned:</span>
            <Badge
              style={{
                backgroundColor: `${QUADRANT_INFO[submission.classification.quadrant].color}20`,
                color: QUADRANT_INFO[submission.classification.quadrant].color,
                border: `2px solid ${QUADRANT_INFO[submission.classification.quadrant].color}`
              }}
            >
              {QUADRANT_INFO[submission.classification.quadrant].fullName}
            </Badge>
          </div>
        )}
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto" />
          <p className="text-muted-foreground">Loading submissions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Beautiful Status Counters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Pending Counter */}
        <Card className="relative overflow-hidden border-yellow-500/30 hover:border-yellow-500/50 transition-all duration-300 hover:shadow-xl hover:scale-105 group">
          <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardContent className="pt-6 relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Pending</p>
                <p className="text-4xl font-bold bg-gradient-to-r from-yellow-500 to-yellow-600 bg-clip-text text-transparent">
                  {pendingSubmissions.length}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-yellow-500/10 group-hover:bg-yellow-500/20 transition-colors">
                <Clock className="h-8 w-8 text-yellow-500" />
              </div>
            </div>
            <div className="mt-4 h-1.5 bg-secondary/20 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-full transition-all duration-1000"
                style={{ width: `${Math.min(100, (pendingSubmissions.length / Math.max(1, submissions.length)) * 100)}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Approved Counter */}
        <Card className="relative overflow-hidden border-green-500/30 hover:border-green-500/50 transition-all duration-300 hover:shadow-xl hover:scale-105 group">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardContent className="pt-6 relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Approved</p>
                <p className="text-4xl font-bold bg-gradient-to-r from-green-500 to-green-600 bg-clip-text text-transparent">
                  {approvedSubmissions.length}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-green-500/10 group-hover:bg-green-500/20 transition-colors">
                <CheckCircle className="h-8 w-8 text-green-500" />
              </div>
            </div>
            <div className="mt-4 h-1.5 bg-secondary/20 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-green-500 to-green-600 rounded-full transition-all duration-1000"
                style={{ width: `${Math.min(100, (approvedSubmissions.length / Math.max(1, submissions.length)) * 100)}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Rejected Counter */}
        <Card className="relative overflow-hidden border-red-500/30 hover:border-red-500/50 transition-all duration-300 hover:shadow-xl hover:scale-105 group">
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardContent className="pt-6 relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Rejected</p>
                <p className="text-4xl font-bold bg-gradient-to-r from-red-500 to-red-600 bg-clip-text text-transparent">
                  {rejectedSubmissions.length}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-red-500/10 group-hover:bg-red-500/20 transition-colors">
                <XCircle className="h-8 w-8 text-red-500" />
              </div>
            </div>
            <div className="mt-4 h-1.5 bg-secondary/20 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-red-500 to-red-600 rounded-full transition-all duration-1000"
                style={{ width: `${Math.min(100, (rejectedSubmissions.length / Math.max(1, submissions.length)) * 100)}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="pending" className="gap-2">
            <Clock className="h-4 w-4" />
            Pending ({pendingSubmissions.length})
          </TabsTrigger>
          <TabsTrigger value="approved" className="gap-2">
            <CheckCircle className="h-4 w-4" />
            Approved ({approvedSubmissions.length})
          </TabsTrigger>
          <TabsTrigger value="rejected" className="gap-2">
            <XCircle className="h-4 w-4" />
            Rejected ({rejectedSubmissions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4 mt-6">
          {pendingSubmissions.length === 0 ? (
            <Card className="shadow-glow">
              <CardContent className="py-12 text-center">
                <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No pending submissions</p>
              </CardContent>
            </Card>
          ) : (
            pendingSubmissions.map(submission => (
              <SubmissionCard key={submission.id} submission={submission} />
            ))
          )}
        </TabsContent>

        <TabsContent value="approved" className="space-y-4 mt-6">
          {approvedSubmissions.length === 0 ? (
            <Card className="shadow-glow">
              <CardContent className="py-12 text-center">
                <CheckCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No approved submissions</p>
              </CardContent>
            </Card>
          ) : (
            approvedSubmissions.map(submission => (
              <SubmissionCard key={submission.id} submission={submission} />
            ))
          )}
        </TabsContent>

        <TabsContent value="rejected" className="space-y-4 mt-6">
          {rejectedSubmissions.length === 0 ? (
            <Card className="shadow-glow">
              <CardContent className="py-12 text-center">
                <XCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No rejected submissions</p>
              </CardContent>
            </Card>
          ) : (
            rejectedSubmissions.map(submission => (
              <SubmissionCard key={submission.id} submission={submission} />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
