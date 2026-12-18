import type { Program } from '../../models/programs.types';
import { audienceLabel, filterPrograms, myPrograms } from '../programFilters';

const program = (over: Partial<Program>): Program => ({
  id: 'x',
  title: 'Program',
  subtitle: '',
  icon: 'git',
  tone: 'gr',
  audience: ['student'],
  length: '12 weeks',
  hours: 'individual',
  schedule: '23 Nov to 15 Feb 2027',
  start: '',
  seats: null,
  applyState: 'open',
  outcome: '',
  prerequisite: '',
  status: null,
  applicationLabel: null,
  week: null,
  weeks: null,
  ...over,
});

const programs = [
  program({ id: 'gsoc', status: 'enrolled' }),
  program({ id: 'icpc', status: 'screening' }),
  program({
    id: 'pro',
    audience: ['student', 'professional'],
    schedule: 'Evenings and weekends',
  }),
];
const ids = (list: { id: string }[]) => list.map(p => p.id);

describe('filterPrograms', () => {
  it('all returns everything', () => {
    expect(filterPrograms(programs, 'all')).toHaveLength(3);
  });
  it('filters by audience', () => {
    expect(ids(filterPrograms(programs, 'student'))).toEqual([
      'gsoc',
      'icpc',
      'pro',
    ]);
    expect(ids(filterPrograms(programs, 'professional'))).toEqual(['pro']);
  });
  it('flexible: evenings and weekends', () => {
    expect(ids(filterPrograms(programs, 'flexible'))).toEqual(['pro']);
  });
});

describe('helpers', () => {
  it('audienceLabel', () => {
    expect(audienceLabel(['student', 'professional'])).toBe(
      'students and working professionals',
    );
  });
  it('myPrograms: enrolled or in selection', () => {
    expect(ids(myPrograms(programs))).toEqual(['gsoc', 'icpc']);
  });
});
