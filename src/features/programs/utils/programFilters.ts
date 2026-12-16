import type { AudienceFilter, Program } from '../models/programs.types';

const FLEXIBLE = /weekend|evening|flexible|self-paced/i;

/** Explore chips: who it's for, or fits around work (evenings / weekends / flexible). */
export function filterPrograms(
  programs: Program[],
  filter: AudienceFilter,
): Program[] {
  switch (filter) {
    case 'all':
      return programs;
    case 'flexible':
      return programs.filter(p => FLEXIBLE.test(p.schedule));
    default:
      return programs.filter(p => p.audience.includes(filter));
  }
}

/** "students and working professionals" (prototype: who.join(' and ').toLowerCase()) */
export function audienceLabel(audience: Program['audience']): string {
  return audience
    .map(a => (a === 'student' ? 'students' : 'working professionals'))
    .join(' and ');
}

/** Programs shown under "My program": enrolled or in selection. */
export const myPrograms = (programs: Program[]) =>
  programs.filter(p => p.status !== null);
