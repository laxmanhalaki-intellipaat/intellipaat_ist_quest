import { getStateFromPath } from '@react-navigation/native';
import { linking } from '../linking';

const routeOf = (path: string) =>
  getStateFromPath(path, linking.config as never)?.routes.at(-1);

describe('linking: Compete, Programs and Assessments are separate flows', () => {
  it('compete opens the Compete tab', () => {
    const main = routeOf('compete');
    expect(main?.name).toBe('Main');
    expect(main?.state?.routes.at(-1)?.name).toBe('CompeteTab');
  });

  it.each(['programs', 'github'])('%s opens the Programs screen', path => {
    expect(routeOf(path)?.name).toBe('Programs');
  });

  it('assessments is its own screen; learn opens the Learn tab', () => {
    expect(routeOf('assessments')?.name).toBe('Assessments');
    const tab = routeOf('learn')?.state?.routes.at(-1);
    expect(tab?.name).toBe('LearnTab');
    expect(tab?.state?.routes.map(r => r.name)).toEqual(['Learn']);
  });

  it('a learning path link keeps Learn behind it', () => {
    const tab = routeOf('learnpath')?.state?.routes.at(-1);
    expect(tab?.state?.routes.map(r => r.name)).toEqual(['Learn', 'LearnPath']);
  });

  it('a program and a program task keep their own links', () => {
    expect(routeOf('programs/5')).toMatchObject({
      name: 'Program',
      params: { programId: '5' },
    });
    expect(routeOf('programs/tasks/9')).toMatchObject({
      name: 'ProgramTask',
      params: { taskId: '9' },
    });
  });
});
