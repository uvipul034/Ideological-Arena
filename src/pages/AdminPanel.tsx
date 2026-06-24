import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { profilesApi, classificationsApi } from '@/db/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Loader2, CheckCircle, XCircle, Clock, Shield, Users } from 'lucide-react';
import { QUADRANT_INFO } from '@/lib/constants/quadrants';
import { QUIZ_QUESTIONS } from '@/lib/constants/quiz';
import type { QuadrantType, Profile } from '@/types';

interface QuizSubmission {
  id: string;
  user_id: string;
  answers: Record<string, number>;
  status: 'pending' | 'approved' | 'rejected';
  assigned_quadrant: QuadrantType | null;
  admin_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  profile?: Profile;
}

export default function AdminPanel() {
  const [submissions, setSubmissions] = useState<QuizSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<QuizSubmission | null>(null);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [selectedQuadrant, setSelectedQuadrant] = useState<QuadrantType>('MV');
  const [adminNotes, setAdminNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    checkAdminAndLoadData();
  }, []);

  const checkAdminAndLoadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      const profile = await profilesApi.getById(user.id);
      if (profile?.role !== 'admin') {
        toast({
          title: 'Access Denied',
          description: 'Only Overlords can access this page',
          variant: 'destructive'
        });
        navigate('/');
        return;
      }

      setIsAdmin(true);
      await loadSubmissions();
    } catch (error: any) {
      console.error('Error checking admin status:', error);
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const loadSubmissions = async () => {
    try {
      const { data, error } = await supabase
        .from('quiz_submissions')
        .select('*, profile:profiles(*)')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setSubmissions(data || []);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleReview = (submission: QuizSubmission) => {
    setSelectedSubmission(submission);
    setSelectedQuadrant(submission.assigned_quadrant || 'MV');
    setAdminNotes(submission.admin_notes || '');
    setReviewDialogOpen(true);
  };

  const handleApprove = async () => {
    if (!selectedSubmission) return;

    setProcessing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Update submission
      const { error: updateError } = await supabase
        .from('quiz_submissions')
        .update({
          status: 'approved',
          assigned_quadrant: selectedQuadrant,
          admin_notes: adminNotes,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', selectedSubmission.id);

      if (updateError) throw updateError;

      // Create or update classification
      const existing = await classificationsApi.getByUserId(selectedSubmission.user_id);
      
      if (existing) {
        await classificationsApi.update(
          selectedSubmission.user_id,
          selectedQuadrant,
          0,
          selectedSubmission.answers
        );
      } else {
        await classificationsApi.create(
          selectedSubmission.user_id,
          selectedQuadrant,
          0,
          selectedSubmission.answers
        );
      }

      toast({
        title: 'Approved',
        description: 'User has been assigned to the quadrant'
      });

      setReviewDialogOpen(false);
      await loadSubmissions();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedSubmission) return;

    setProcessing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('quiz_submissions')
        .update({
          status: 'rejected',
          admin_notes: adminNotes,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', selectedSubmission.id);

      if (error) throw error;

      toast({
        title: 'Rejected',
        description: 'Submission has been rejected'
      });

      setReviewDialogOpen(false);
      await loadSubmissions();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setProcessing(false);
    }
  };

  const filteredSubmissions = submissions.filter(s => {
    if (activeTab === 'all') return true;
    return s.status === activeTab;
  });

  const pendingCount = submissions.filter(s => s.status === 'pending').length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-background p-4 xl:p-8 pt-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold glow-primary mb-2 flex items-center gap-3">
              <Shield className="h-10 w-10" />
              Overlord Panel
            </h1>
            <p className="text-muted-foreground">Review and assign user classifications</p>
          </div>
          {pendingCount > 0 && (
            <Badge variant="destructive" className="text-lg px-4 py-2">
              {pendingCount} Pending
            </Badge>
          )}
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="pending" className="gap-2">
              <Clock className="h-4 w-4" />
              Pending ({submissions.filter(s => s.status === 'pending').length})
            </TabsTrigger>
            <TabsTrigger value="approved" className="gap-2">
              <CheckCircle className="h-4 w-4" />
              Approved ({submissions.filter(s => s.status === 'approved').length})
            </TabsTrigger>
            <TabsTrigger value="rejected" className="gap-2">
              <XCircle className="h-4 w-4" />
              Rejected ({submissions.filter(s => s.status === 'rejected').length})
            </TabsTrigger>
            <TabsTrigger value="all" className="gap-2">
              <Users className="h-4 w-4" />
              All ({submissions.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="space-y-4 mt-6">
            {filteredSubmissions.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Users className="h-16 w-16 text-muted-foreground mb-4" />
                  <p className="text-lg text-muted-foreground">No submissions found</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {filteredSubmissions.map((submission) => (
                  <Card key={submission.id} className="shadow-glow hover:shadow-glow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                            {submission.profile?.username.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <CardTitle>{submission.profile?.username || 'Unknown User'}</CardTitle>
                            <CardDescription>
                              Submitted {new Date(submission.created_at).toLocaleString()}
                            </CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {submission.status === 'pending' && (
                            <Badge variant="secondary">
                              <Clock className="h-3 w-3 mr-1" />
                              Pending
                            </Badge>
                          )}
                          {submission.status === 'approved' && submission.assigned_quadrant && (
                            <Badge
                              style={{
                                backgroundColor: `${QUADRANT_INFO[submission.assigned_quadrant].color}20`,
                                color: QUADRANT_INFO[submission.assigned_quadrant].color,
                                border: `2px solid ${QUADRANT_INFO[submission.assigned_quadrant].color}`
                              }}
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              {QUADRANT_INFO[submission.assigned_quadrant].name}
                            </Badge>
                          )}
                          {submission.status === 'rejected' && (
                            <Badge variant="destructive">
                              <XCircle className="h-3 w-3 mr-1" />
                              Rejected
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm font-semibold mb-2">Quiz Responses:</p>
                          <div className="text-sm text-muted-foreground space-y-1">
                            {Object.entries(submission.answers).map(([questionId, answerIndex]) => {
                              const question = QUIZ_QUESTIONS.find(q => q.id === questionId);
                              if (!question) return null;
                              return (
                                <div key={questionId} className="p-2 bg-secondary/30 rounded">
                                  <p className="font-medium">{question.question}</p>
                                  <p className="text-xs mt-1">→ {question.options[answerIndex as number].text}</p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        {submission.admin_notes && (
                          <div>
                            <p className="text-sm font-semibold mb-1">Admin Notes:</p>
                            <p className="text-sm text-muted-foreground">{submission.admin_notes}</p>
                          </div>
                        )}
                        <div className="flex gap-2 pt-2">
                          <Button
                            onClick={() => handleReview(submission)}
                            variant={submission.status === 'pending' ? 'default' : 'outline'}
                            size="sm"
                          >
                            {submission.status === 'pending' ? 'Review' : 'View Details'}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Review Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review Quiz Submission</DialogTitle>
            <DialogDescription>
              Assign quadrant and provide feedback for {selectedSubmission?.profile?.username}
            </DialogDescription>
          </DialogHeader>

          {selectedSubmission && (
            <div className="space-y-6">
              <div>
                <Label>Assign Quadrant</Label>
                <Select value={selectedQuadrant} onValueChange={(value) => setSelectedQuadrant(value as QuadrantType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(QUADRANT_INFO).map(([key, info]) => (
                      <SelectItem key={key} value={key}>
                        <div className="flex items-center gap-2">
                          <div
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: info.color }}
                          />
                          {info.fullName}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Admin Notes (Optional)</Label>
                <Textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add notes about this classification..."
                  rows={4}
                />
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={handleApprove}
                  disabled={processing}
                  className="flex-1"
                >
                  {processing ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  )}
                  Approve & Assign
                </Button>
                <Button
                  onClick={handleReject}
                  disabled={processing}
                  variant="destructive"
                  className="flex-1"
                >
                  {processing ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <XCircle className="h-4 w-4 mr-2" />
                  )}
                  Reject
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
