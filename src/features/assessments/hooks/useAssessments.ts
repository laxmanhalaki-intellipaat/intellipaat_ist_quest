import { useAsyncData } from '@hooks/useAsyncData';
import { assessmentsApi } from '../api/assessments.api';

/** To do + Completed lists for the Assessments screen. */
export function useAssessments() {
  return useAsyncData(async () => {
    const [todo, completed] = await Promise.all([
      assessmentsApi.todo(),
      assessmentsApi.completed(),
    ]);
    return { todo, completed };
  });
}
