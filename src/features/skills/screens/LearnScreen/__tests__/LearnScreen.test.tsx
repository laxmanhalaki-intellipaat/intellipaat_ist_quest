import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { LearnScreen } from '../LearnScreen';

const mockNavigate = jest.fn();
let mockParams: { skillId?: string } | undefined;
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
  useRoute: () => ({ params: mockParams }),
}));

beforeEach(() => {
  mockNavigate.mockClear();
  mockParams = undefined;
});

// Data: the real GET /quest/mastery sample (services/api/quest/__samples__).
describe('LearnScreen', () => {
  it('shows the first skill at its current level with the server steps', async () => {
    await renderWithProviders(<LearnScreen />);
    expect(await screen.findByTestId('learn.stepper')).toBeTruthy();
    expect(screen.getByText('Topics in L1')).toBeTruthy();
    expect(screen.getByTestId('learn.nextStep.title')).toHaveTextContent(
      'Solve 4 L1 practice problems',
    );
    expect(screen.getByTestId('learn.gates.count')).toHaveTextContent(
      '1 of 3 steps done',
    );
    expect(screen.getByText('3 of 4 solved')).toBeTruthy();
    // "Big-O for simple loops" has 0 problems
    expect(screen.getByTestId('learn.topic.2')).toHaveTextContent(
      /No practice problems yet$/,
    );
  });

  it('selecting a future level changes the next step', async () => {
    await renderWithProviders(<LearnScreen />);
    await fireEvent.press(await screen.findByTestId('learn.level.4'));
    expect(screen.getByTestId('learn.nextStep.title')).toHaveTextContent(
      'Finish L1 first',
    );
    // the server has no topics or steps for it: none are made up
    expect(screen.getByTestId('learn.otherLevel')).toHaveTextContent(
      /once you verify L3/,
    );
    expect(screen.queryByTestId('learn.topics')).toBeNull();
    expect(screen.queryByTestId('learn.gates')).toBeNull();
    await fireEvent.press(screen.getByTestId('learn.nextStep.goToCurrent'));
    expect(screen.getByText('Topics in L1')).toBeTruthy();
  });

  it('switches skill; Practise opens the topic problem the server names', async () => {
    await renderWithProviders(<LearnScreen />);
    await fireEvent.press(
      await screen.findByTestId('learn.skillTab.demo-problem-solving'),
    );
    expect(screen.getByTestId('learn.goalReached')).toBeTruthy();
    await fireEvent.press(
      await screen.findByTestId('learn.skillTab.demo-python'),
    );
    expect(screen.getByText('Topics in L3')).toBeTruthy();
    // Recursion (topic 3) names problem 5; the next step uses it too
    await fireEvent.press(screen.getByTestId('learn.nextStep.practise'));
    expect(mockNavigate).toHaveBeenLastCalledWith('CodeLab', {
      problemId: '5',
    });
    await fireEvent.press(screen.getByTestId('learn.topic.2.practise'));
    expect(mockNavigate).toHaveBeenLastCalledWith('CodeLab', {
      problemId: '5',
    });
    // Sorting and searching names none: the Practice tab
    await fireEvent.press(screen.getByTestId('learn.topic.1.practise'));
    expect(mockNavigate).toHaveBeenLastCalledWith('Main', {
      screen: 'PracticeTab',
    });
  });

  it('opens the skill passed from Today and the diagnostic', async () => {
    mockParams = { skillId: 'demo-sql' };
    await renderWithProviders(<LearnScreen />);
    expect(await screen.findByText('Topics in L1')).toBeTruthy();
    expect(screen.getByTestId('learn.nextStep.title')).toHaveTextContent(
      'Lab practical: query the college library database',
    );
    await fireEvent.press(screen.getByTestId('learn.findLevel'));
    expect(mockNavigate).toHaveBeenCalledWith('Diagnostic');
  });

  it('shows the level path, and opens Assessments as its own screen', async () => {
    await renderWithProviders(<LearnScreen />);
    const here = await screen.findByTestId('learn.level.1');
    expect(here).toHaveTextContent(/You are here/);
    expect(screen.getByTestId('learn.level.6')).toHaveTextContent(/Level 6/);
    expect(screen.getByTestId('learn.summary')).toHaveTextContent(
      /Semester goal: L\d/,
    );
    await fireEvent.press(screen.getByTestId('learn.assessments'));
    expect(mockNavigate).toHaveBeenLastCalledWith('Assessments');
  });

  // Data: the real /lp/dashboard sample
  it('shows the learning path card: Continue and See path', async () => {
    await renderWithProviders(<LearnScreen />);
    const card = await screen.findByTestId('learnPathCard');
    expect(card).toHaveTextContent(/Python Foundations.*3 of 6 done/);
    expect(screen.getByTestId('learnPathCard.level')).toHaveTextContent(
      'Level 2 · Explorer · 113 XP',
    );
    await fireEvent.press(screen.getByTestId('learnPathCard.continue'));
    expect(mockNavigate).toHaveBeenLastCalledWith('LearnExercise', {
      exerciseId: '4',
      pathId: 1,
    });
    await fireEvent.press(screen.getByTestId('learnPathCard.seePath'));
    expect(mockNavigate).toHaveBeenLastCalledWith('Main', {
      screen: 'LearnTab',
      params: { screen: 'LearnPath', params: { pathId: 1 } },
    });
  });

  it('hides the learning path card when it cannot load', async () => {
    server.use(
      http.get('*/lp/dashboard', () =>
        HttpResponse.json(
          { code: 'x', message: 'down', data: { status: 500 } },
          { status: 500 },
        ),
      ),
    );
    await renderWithProviders(<LearnScreen />);
    expect(await screen.findByTestId('learn.stepper')).toBeTruthy();
    expect(screen.queryByTestId('learnPathCard')).toBeNull();
  });
});
