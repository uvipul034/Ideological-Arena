import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';
import { quizzesApi } from '@/db/api';
import { useToast } from '@/hooks/use-toast';
import { Plus, X } from 'lucide-react';

interface CreateQuizDialogProps {
  onQuizCreated?: () => void;
}

export default function CreateQuizDialog({ onQuizCreated }: CreateQuizDialogProps) {
  const [open, setOpen] = useState(false);
  const [quizType, setQuizType] = useState<'poll' | 'debate'>('poll');
  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [maxWords, setMaxWords] = useState(150);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  const handleAddOption = () => {
    if (options.length < 6) {
      setOptions([...options, '']);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast({
        title: 'Title required',
        description: 'Please enter a title for the quiz.',
        variant: 'destructive'
      });
      return;
    }

    if (!question.trim()) {
      toast({
        title: 'Question required',
        description: 'Please enter a question.',
        variant: 'destructive'
      });
      return;
    }

    if (quizType === 'poll') {
      const validOptions = options.filter(opt => opt.trim());
      if (validOptions.length < 2) {
        toast({
          title: 'Not enough options',
          description: 'Please provide at least 2 options for the poll.',
          variant: 'destructive'
        });
        return;
      }
    }

    setSubmitting(true);
    try {
      await quizzesApi.create({
        title: title.trim(),
        question: question.trim(),
        quiz_type: quizType,
        options: quizType === 'poll' ? options.filter(opt => opt.trim()) : undefined,
        max_words: quizType === 'debate' ? maxWords : undefined
      });

      toast({
        title: 'Quiz created',
        description: 'Your quiz has been posted successfully.'
      });

      setOpen(false);
      resetForm();
      onQuizCreated?.();
    } catch (error: any) {
      toast({
        title: 'Creation failed',
        description: error.message || 'Failed to create quiz',
        variant: 'destructive'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setQuizType('poll');
    setTitle('');
    setQuestion('');
    setOptions(['', '']);
    setMaxWords(150);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) resetForm();
    }}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Create Quiz
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Classification Quiz</DialogTitle>
          <DialogDescription>
            Create a poll or debate question for the community
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label>Quiz Type</Label>
            <RadioGroup value={quizType} onValueChange={(value) => setQuizType(value as 'poll' | 'debate')}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="poll" id="poll" />
                <Label htmlFor="poll" className="font-normal cursor-pointer">
                  Poll - Multiple choice question
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="debate" id="debate" />
                <Label htmlFor="debate" className="font-normal cursor-pointer">
                  Debate - Open-ended question with text responses
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Weekly Classification Quiz"
              maxLength={100}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="question">Question</Label>
            <Textarea
              id="question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Enter your question here..."
              rows={3}
            />
          </div>

          {quizType === 'poll' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Options</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddOption}
                  disabled={options.length >= 6}
                  className="gap-1"
                >
                  <Plus className="h-3 w-3" />
                  Add Option
                </Button>
              </div>
              {options.map((option, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={option}
                    onChange={(e) => handleOptionChange(index, e.target.value)}
                    placeholder={`Option ${index + 1}`}
                    maxLength={100}
                  />
                  {options.length > 2 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveOption(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}

          {quizType === 'debate' && (
            <div className="space-y-2">
              <Label htmlFor="maxWords">Maximum Words</Label>
              <Input
                id="maxWords"
                type="number"
                value={maxWords}
                onChange={(e) => setMaxWords(Math.max(10, Math.min(500, parseInt(e.target.value) || 150)))}
                min={10}
                max={500}
              />
              <p className="text-xs text-muted-foreground">
                Users can write up to {maxWords} words in their response
              </p>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex-1"
            >
              {submitting ? 'Creating...' : 'Create Quiz'}
            </Button>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
