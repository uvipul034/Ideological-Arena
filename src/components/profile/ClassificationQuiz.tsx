import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { QUIZ_QUESTIONS } from '@/lib/constants/quiz';
import { supabase } from '@/db/supabase';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ArrowRight, ArrowLeft, CheckCircle, Clock } from 'lucide-react';

interface ClassificationQuizProps {
  userId: string;
  onComplete: () => void;
  onCancel: () => void;
}

export function ClassificationQuiz({ userId, onComplete, onCancel }: ClassificationQuizProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const progress = (Object.keys(answers).length / QUIZ_QUESTIONS.length) * 100;
  const currentQ = QUIZ_QUESTIONS[currentQuestion];
  const isLastQuestion = currentQuestion === QUIZ_QUESTIONS.length - 1;
  const canProceed = answers[currentQ.id] !== undefined;

  const handleAnswer = (optionIndex: number) => {
    setAnswers({ ...answers, [currentQ.id]: optionIndex });
  };

  const handleNext = () => {
    if (currentQuestion < QUIZ_QUESTIONS.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length !== QUIZ_QUESTIONS.length) {
      toast({
        title: 'Incomplete Quiz',
        description: 'Please answer all questions before submitting.',
        variant: 'destructive'
      });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('quiz_submissions')
        .insert({
          user_id: userId,
          answers: answers,
          status: 'pending'
        });

      if (error) throw error;

      setSubmitted(true);

      toast({
        title: 'Quiz Submitted!',
        description: 'Your responses have been sent to the Overlord for review.',
      });

      setTimeout(() => {
        onComplete();
      }, 3000);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit quiz',
        variant: 'destructive'
      });
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Card className="border-2 border-primary">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-20 w-20 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
            <Clock className="h-12 w-12 text-white" />
          </div>
          <CardTitle className="text-3xl">Quiz Submitted!</CardTitle>
          <CardDescription>Awaiting Overlord's divine judgment</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center p-6 rounded-lg bg-secondary/50">
            <p className="text-lg mb-4">
              Your responses have been submitted for review.
            </p>
            <p className="text-sm text-muted-foreground">
              The Overlord will review your answers and assign you to the appropriate quadrant.
              You will be notified once the review is complete.
            </p>
          </div>
          <div className="text-center text-sm text-muted-foreground">
            Redirecting to your profile...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ideological Classification Quiz</CardTitle>
        <CardDescription>
          Answer {QUIZ_QUESTIONS.length} questions to determine your quadrant
        </CardDescription>
        <div className="mt-4">
          <div className="flex justify-between text-sm text-muted-foreground mb-2">
            <span>Question {currentQuestion + 1} of {QUIZ_QUESTIONS.length}</span>
            <span>{Math.round(progress)}% Complete</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">{currentQ.question}</h3>
          <RadioGroup
            value={answers[currentQ.id]?.toString()}
            onValueChange={(value) => handleAnswer(parseInt(value))}
          >
            {currentQ.options.map((option, index) => (
              <div key={index} className="flex items-center space-x-3 p-4 rounded-lg border border-border hover:bg-secondary/50 transition-colors">
                <RadioGroupItem value={index.toString()} id={`option-${index}`} />
                <Label 
                  htmlFor={`option-${index}`} 
                  className="flex-1 cursor-pointer text-base"
                >
                  {option.text}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </div>

        <div className="flex justify-between pt-4">
          <Button
            variant="outline"
            onClick={currentQuestion === 0 ? onCancel : handlePrevious}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            {currentQuestion === 0 ? 'Cancel' : 'Previous'}
          </Button>

          {isLastQuestion ? (
            <Button
              onClick={handleSubmit}
              disabled={!canProceed || submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  Submit
                  <CheckCircle className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              disabled={!canProceed}
            >
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
