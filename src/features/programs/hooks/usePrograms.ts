import { useAsyncData } from '@hooks/useAsyncData';
import { programsApi } from '../api/programs.api';

/** Explore list + FAQs (GET /quest/programs). */
export function usePrograms() {
  return useAsyncData(programsApi.getOverview);
}
