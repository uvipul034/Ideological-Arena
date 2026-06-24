import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { quizzesApi } from '@/db/api';
import { useToast } from '@/hooks/use-toast';
import { getAvatarUrl } from '@/lib/defaultAvatars';
import { 
  MessageSquare, 
  BarChart3, 
  Trash2, 
  CheckCircle2,
  Clock,
  Users
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import type { Quiz, QuizResponse, QuizStats } from '@/types';

interface QuizCardProps {
  quiz: Quiz;
  isOverlord: boolean;
  onDelete?: () => void;
}

export default function QuizCard({ quiz, isOverlord, onDelete }: QuizCardProps) {
  const [hasResponded, setHasResponded] = useState(false);
  const [responses, setResponses] = useState<QuizResponse[]>([]);
  const [stats, setStats] = useState<QuizStats | null>(null);
  const [showResponses, setShowResponses] = useState(false);
  const [responseText, setResponseText] = useState('');
  const [selectedOption, setSelectedOption] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    checkResponse();
    loadStats();
  }, [quiz.id]);

  const checkResponse = async () => {
    try {
      const responded = await quizzesApi.hasUserResponded(quiz.id);
      setHasResponded(responded);
    } catch (error) {
      console.error('Error checking response:', error);
    }
  };

  const loadStats = async () => {
    try {
      const data = await quizzesApi.getStats(quiz.id);
      setStats(data);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadResponses = async () => {
    try {
      const data = await quizzesApi.getResponses(quiz.id);
      setResponses(data);
    } catch (error) {
      console.error('Error loading responses:', error);
    }
  };

  const handleSubmit = async () => {
    if (quiz.quiz_type === 'debate' && wordCount > quiz.max_words) {
      toast({
        title: 'Word limit exceeded',
        description: `Please keep your response under ${quiz.max_words} words.`,
        variant: 'destructive'
      });
      return;
    }

    if (quiz.quiz_type === 'poll' && !selectedOption) {
      toast({
        title: 'No option selected',
        description: 'Please select an option before submitting.',
        variant: 'destructive'
      });
      return;
    }

    if (quiz.quiz_type === 'debate' && !responseText.trim()) {
      toast({
        title: 'Empty response',
        description: 'Please write a response before submitting.',
        variant: 'destructive'
      });
      return;
    }

    setSubmitting(true);
    try {
      await quizzesApi.submitResponse({
        quiz_id: quiz.id,
        response_text: quiz.quiz_type === 'debate' ? responseText : undefined,
        selected_option: quiz.quiz_type === 'poll' ? selectedOption : undefined
      });

      toast({
        title: 'Response submitted',
        description: 'Your response has been recorded successfully.'
      });

      setHasResponded(true);
      setResponseText('');
      setSelectedOption('');
      loadStats();
    } catch (error: any) {
      toast({
        title: 'Submission failed',
        description: error.message || 'Failed to submit response',
        variant: 'destructive'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this quiz?')) return;

    try {
      await quizzesApi.delete(quiz.id);
      toast({
        title: 'Quiz deleted',
        description: 'The quiz has been removed successfully.'
      });
      onDelete?.();
    } catch (error: any) {
      toast({
        title: 'Delete failed',
        description: error.message || 'Failed to delete quiz',
        variant: 'destructive'
      });
    }
  };

  const handleTextChange = (text: string) => {
    setResponseText(text);
    const words = text.trim().split(/\s+/).filter(w => w.length > 0);
    setWordCount(words.length);
  };

  const handleViewResponses = () => {
    loadResponses();
    setShowResponses(true);
  };

  const getTotalVotes = () => {
    if (!stats?.poll_results) return 0;
    return Object.values(stats.poll_results).reduce((sum, count) => sum + count, 0);
  };

  const getOptionPercentage = (option: string) => {
    if (!stats?.poll_results) return 0;
    const total = getTotalVotes();
    if (total === 0) return 0;
    return Math.round(((stats.poll_results[option] || 0) / total) * 100);
  };

  return (
    <Card className="shadow-glow hover:shadow-glow-lg transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant={quiz.quiz_type === 'poll' ? 'default' : 'secondary'}>
                {quiz.quiz_type === 'poll' ? 'Poll' : 'Debate'}
              </Badge>
              {hasResponded && (
                <Badge variant="outline" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Responded
                </Badge>
              )}
            </div>
            <CardTitle className="text-xl">{quiz.title}</CardTitle>
            <p className="text-sm text-muted-foreground mt-2">{quiz.question}</p>
          </div>
          {isOverlord && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
        <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatDistanceToNow(new Date(quiz.created_at), { addSuffix: true })}
          </div>
          <div className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            {stats?.total_responses || 0} responses
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!hasResponded && quiz.quiz_type === 'poll' && quiz.options && (
          <div className="space-y-2">
            {quiz.options.map((option) => (
              <button
                key={option}
                onClick={() => setSelectedOption(option)}
                className={`w-full p-3 rounded-lg border-2 text-left transition-all ${
                  selectedOption === option
                    ? 'border-primary bg-primary/10'
                    : 'border-border hover:border-primary/50'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        )}

        {!hasResponded && quiz.quiz_type === 'debate' && (
          <div className="space-y-2">
            <Textarea
              value={responseText}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder="Share your thoughts..."
              rows={6}
              className="resize-none"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Maximum {quiz.max_words} words</span>
              <span className={wordCount > quiz.max_words ? 'text-destructive font-semibold' : ''}>
                {wordCount} / {quiz.max_words}
              </span>
            </div>
          </div>
        )}

        {hasResponded && quiz.quiz_type === 'poll' && stats?.poll_results && quiz.options && (
          <div className="space-y-3">
            {quiz.options.map((option) => {
              const percentage = getOptionPercentage(option);
              const votes = stats.poll_results?.[option] || 0;
              return (
                <div key={option} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{option}</span>
                    <span className="text-muted-foreground">{votes} votes ({percentage}%)</span>
                  </div>
                  <Progress value={percentage} className="h-2" />
                </div>
              );
            })}
          </div>
        )}

        <div className="flex gap-2 pt-2">
          {!hasResponded && (
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex-1"
            >
              {submitting ? 'Submitting...' : 'Submit Response'}
            </Button>
          )}
          <Dialog open={showResponses} onOpenChange={setShowResponses}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                onClick={handleViewResponses}
                className="flex-1"
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                View Responses
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh]">
              <DialogHeader>
                <DialogTitle>Responses</DialogTitle>
                <DialogDescription>
                  {responses.length} {responses.length === 1 ? 'response' : 'responses'}
                </DialogDescription>
              </DialogHeader>
              <ScrollArea className="max-h-[60vh] pr-4">
                <div className="space-y-4">
                  {responses.map((response) => (
                    <div key={response.id} className="p-4 rounded-lg bg-secondary/30 border border-border">
                      <div className="flex items-center gap-3 mb-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={getAvatarUrl(response.user?.avatar_url || '', response.user?.id || '')} />
                          <AvatarFallback>
                            {response.user?.username?.charAt(0).toUpperCase() || '?'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{response.user?.username}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(response.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                      {response.response_text && (
                        <p className="text-sm whitespace-pre-wrap">{response.response_text}</p>
                      )}
                      {response.selected_option && (
                        <Badge variant="secondary">{response.selected_option}</Badge>
                      )}
                    </div>
                  ))}
                  {responses.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>No responses yet</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </DialogContent>
          </Dialog>
        </div>
      </CardContent>
    </Card>
  );
}
