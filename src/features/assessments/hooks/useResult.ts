import { useAsyncData } from '@hooks/useAsyncData';
import { assessmentsApi } from '../api/assessments.api';
import type { AssessmentResult } from '../models/assessments.types';

/** A released result; nothing is loaded while `id` is null. */
export function useResult(id: string | null) {
  return useAsyncData<AssessmentResult | null>(
    () => (id ? assessmentsApi.result(id) : Promise.resolve(null)),
    [id],
  );
}
