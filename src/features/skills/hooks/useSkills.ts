import { useAsyncData } from '@hooks/useAsyncData';
import { skillsApi } from '../api/skills.api';

/** Learn: the student's skills with levels, topics and gates. */
export function useSkills() {
  return useAsyncData(skillsApi.getSkills);
}
