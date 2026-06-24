import type { QuizQuestion, QuadrantType } from '@/types';

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: '1',
    question: 'How do you prefer to engage with online content?',
    options: [
      { text: 'Deep analysis and research', quadrant: 'DDS', weight: 3 },
      { text: 'Strategic planning and discussion', quadrant: 'PNS', weight: 3 },
      { text: 'Casual browsing and memes', quadrant: 'CML', weight: 3 },
      { text: 'Quick updates and trending topics', quadrant: 'MV', weight: 3 }
    ]
  },
  {
    id: '2',
    question: 'What motivates your participation in online communities?',
    options: [
      { text: 'Sharing knowledge and insights', quadrant: 'DDS', weight: 3 },
      { text: 'Building networks and influence', quadrant: 'PNS', weight: 3 },
      { text: 'Entertainment and fun', quadrant: 'CML', weight: 3 },
      { text: 'Staying informed', quadrant: 'MV', weight: 3 }
    ]
  },
  {
    id: '3',
    question: 'How do you approach decision-making?',
    options: [
      { text: 'Research-based and analytical', quadrant: 'DDS', weight: 3 },
      { text: 'Strategic and calculated', quadrant: 'PNS', weight: 3 },
      { text: 'Intuitive and flexible', quadrant: 'CML', weight: 3 },
      { text: 'Practical and conventional', quadrant: 'MV', weight: 3 }
    ]
  },
  {
    id: '4',
    question: 'What type of content do you create or share most?',
    options: [
      { text: 'In-depth articles or analysis', quadrant: 'DDS', weight: 3 },
      { text: 'Strategic insights or guides', quadrant: 'PNS', weight: 3 },
      { text: 'Memes and humor', quadrant: 'CML', weight: 3 },
      { text: 'News and updates', quadrant: 'MV', weight: 3 }
    ]
  },
  {
    id: '5',
    question: 'How do you prefer to learn new things?',
    options: [
      { text: 'Deep dive into complex topics', quadrant: 'DDS', weight: 3 },
      { text: 'Structured courses and frameworks', quadrant: 'PNS', weight: 3 },
      { text: 'Casual exploration and experimentation', quadrant: 'CML', weight: 3 },
      { text: 'Quick tutorials and summaries', quadrant: 'MV', weight: 3 }
    ]
  }
];

export function calculateQuadrant(answers: Record<string, number>): { quadrant: QuadrantType; score: number } {
  const scores: Record<QuadrantType, number> = {
    DDS: 0,
    PNS: 0,
    CML: 0,
    MV: 0
  };

  Object.entries(answers).forEach(([questionId, optionIndex]) => {
    const question = QUIZ_QUESTIONS.find(q => q.id === questionId);
    if (question && question.options[optionIndex]) {
      const option = question.options[optionIndex];
      scores[option.quadrant] += option.weight;
    }
  });

  const maxScore = Math.max(...Object.values(scores));
  const quadrant = (Object.keys(scores) as QuadrantType[]).find(
    key => scores[key] === maxScore
  ) || 'MV';

  return { quadrant, score: maxScore };
}
