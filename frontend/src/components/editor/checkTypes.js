import { BookOpen, CircleCheck, Flag, ListChecks, MessageSquare } from 'lucide-react';

// How each kind of sub step looks across the editor and the workshop outline.
// tone = Badge variant, text = icon color, bar = step mix segment color.
export const CHECK_TYPES = [
  { id: 'checkpoint', label: 'Checkpoint', Icon: ListChecks, help: 'You approve before they move on.', tone: 'review', text: 'text-review', bar: 'bg-review' },
  { id: 'question', label: 'Question', Icon: MessageSquare, help: 'Free answer, they move on.', tone: 'info', text: 'text-info', bar: 'bg-info' },
  { id: 'qcm', label: 'QCM', Icon: CircleCheck, help: 'Graded automatically.', tone: 'done', text: 'text-done', bar: 'bg-done' },
  { id: 'flag', label: 'Flag', Icon: Flag, help: 'They paste the flag of ./check.', tone: 'help', text: 'text-help', bar: 'bg-help' },
];

export const LESSON_TYPE = {
  id: null,
  label: 'Lesson',
  Icon: BookOpen,
  help: 'Lesson only, they continue freely.',
  tone: 'neutral',
  text: 'text-ink-3',
  bar: 'bg-line-strong',
};

export function checkType(questionType) {
  return CHECK_TYPES.find((type) => type.id === questionType) ?? LESSON_TYPE;
}
