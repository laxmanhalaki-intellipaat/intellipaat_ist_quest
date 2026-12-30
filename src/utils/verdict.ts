const VERDICTS: Record<string, string> = {
  accepted: 'Accepted',
  wrong_answer: 'Wrong answer',
  time_limit: 'Time limit exceeded',
  memory_limit: 'Memory limit exceeded',
  runtime_error: 'Runtime error',
  compile_error: 'Compilation error',
  output_limit: 'Output limit exceeded',
  partial: 'Partially correct',
  system_error: 'System error (not counted)',
};

/** A judge verdict in words, as on the web: "wrong_answer" → "Wrong answer" */
export function verdictLabel(verdict: string | null | undefined): string {
  if (!verdict) return 'Not judged';
  const words = verdict.replace(/_/g, ' ');
  return VERDICTS[verdict] ?? words[0].toUpperCase() + words.slice(1);
}
