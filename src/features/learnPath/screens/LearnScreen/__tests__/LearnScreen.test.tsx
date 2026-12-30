import React from 'react';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { lpApi } from '@services/api/quest';
import { sample } from '@services/api/quest/__samples__';
import { resetQuestMock } from '@services/api/quest/questMock';
import { renderWithProviders } from '@test/renderWithProviders';
import { LearnScreen } from '../LearnScreen';

const mockNavigate = jest.fn();
let mockParams: Record<string, string> | undefined;
const mockListeners: Record<string, () => void> = {};
const mockNav = {
  navigate: mockNavigate,
  goBack: jest.fn(),
  canGoBack: () => true,
  addListener: (event: string, fn: () => void) => {
    mockListeners[event] = fn;
    return () => {};
  },
};
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => mockNav,
  useRoute: () => ({ params: mockParams }),
}));

beforeEach(() => {
  resetQuestMock();
  jest.restoreAllMocks();
  mockNavigate.mockClear();
  mockParams = undefined;
});

/** A second skill, not started, beside the real one. */
const twoSkills = () => {
  const [first] = sample('lpPaths').paths;
  jest.spyOn(lpApi, 'paths').mockResolvedValue({
    paths: [
      {
        ...first,
        id: 7,
        name: 'Web Basics',
        subjectCount: 1,
        hasProgress: false,
      },
      first,
    ],
  });
};

// Data: the real /lp/paths, /lp/journey, /lp/journey/1 and /lp/dashboard samples
describe('LearnScreen', () => {
  it("shows the skill's levels and opens the current one", async () => {
    await renderWithProviders(<LearnScreen />);
    expect(await screen.findByTestId('learn.nextStep.title')).toHaveTextContent(
      'Think Python: Chapters 1 and 2',
    );
    expect(screen.getByTestId('learn.skillTab.1')).toHaveTextContent(
      /Year 1 Programming Path.*In progress · 0 of 3 levels done/,
    );
    expect(screen.getByTestId('learn.level.1')).toHaveTextContent(
      /Python Foundations.*You are here.*Level 1 · 3 of 6 done/,
    );
    expect(screen.getByTestId('learn.level.2')).toHaveTextContent(
      /Level 2 · locked/,
    );
    expect(screen.getByTestId('learn.levelCard')).toHaveTextContent(
      /Level 1: Python Foundations.*3 of 6 exercises done.*50%/,
    );
    expect(screen.getByTestId('learn.about')).toHaveTextContent(
      /Semester: Year 1/,
    );
    expect(screen.getByTestId('learnPath.xp')).toHaveTextContent(/113/);

    await fireEvent.press(screen.getByTestId('learn.nextStep.open'));
    expect(mockNavigate).toHaveBeenLastCalledWith('LearnExercise', {
      exerciseId: '4',
      pathId: 1,
    });
    await fireEvent.press(screen.getByTestId('learn.practise'));
    expect(mockNavigate).toHaveBeenLastCalledWith('Main', {
      screen: 'PracticeTab',
      params: { tab: 'all', skillId: '1' },
    });
    await fireEvent.press(screen.getByTestId('learn.xpHistory'));
    expect(mockNavigate).toHaveBeenLastCalledWith('Main', {
      screen: 'LearnTab',
      params: { screen: 'LearnXp', params: { tab: 'xp' } },
    });
    await fireEvent.press(screen.getByTestId('learn.assessments'));
    expect(mockNavigate).toHaveBeenLastCalledWith('Assessments');
  });

  it('a locked level says what opens it, without asking for its exercises', async () => {
    const subject = jest.spyOn(lpApi, 'subject');
    await renderWithProviders(<LearnScreen />);
    await screen.findByTestId('learn.nextStep');
    subject.mockClear();
    await fireEvent.press(screen.getByTestId('learn.level.2'));
    expect(await screen.findByTestId('learn.level.locked')).toHaveTextContent(
      /Level 2 Data Structures in Python is locked.*Complete "Python Foundations" first/,
    );
    expect(subject).not.toHaveBeenCalled();
  });

  it('starts on the skill being learned; another tab loads its levels', async () => {
    twoSkills();
    const journey = jest.spyOn(lpApi, 'journey');
    await renderWithProviders(<LearnScreen />);
    await screen.findByTestId('learn.nextStep');
    expect(journey).toHaveBeenLastCalledWith(1);
    expect(screen.getByTestId('learn.skillTab.7')).toHaveTextContent(
      /Not started · 1 level$/,
    );
    await fireEvent.press(screen.getByTestId('learn.skillTab.7'));
    await waitFor(() => expect(journey).toHaveBeenLastCalledWith(7));
  });

  it('opens the skill a link asks for', async () => {
    twoSkills();
    mockParams = { skillId: '7' };
    const journey = jest.spyOn(lpApi, 'journey');
    await renderWithProviders(<LearnScreen />);
    await screen.findByTestId('learn.nextStep');
    expect(journey).toHaveBeenCalledWith(7);
    expect(journey).not.toHaveBeenCalledWith(1);
  });

  it('loads the level again when the student comes back from an exercise', async () => {
    const subject = jest.spyOn(lpApi, 'subject');
    await renderWithProviders(<LearnScreen />);
    await screen.findByTestId('learn.nextStep');
    expect(subject).toHaveBeenCalledTimes(1);
    await act(async () => {
      mockListeners.blur();
      mockListeners.focus();
    });
    await waitFor(() => expect(subject).toHaveBeenCalledTimes(2));
  });

  it('no skills, and a skill the server sends without a path', async () => {
    jest.spyOn(lpApi, 'paths').mockResolvedValue({ paths: [] });
    const view = await renderWithProviders(<LearnScreen />);
    expect(await screen.findByTestId('learn.empty')).toHaveTextContent(
      /No skills yet/,
    );
    await view.unmount();
    jest.restoreAllMocks();
    jest.spyOn(lpApi, 'journey').mockResolvedValue({
      path: null,
      mainFlow: [],
      branches: [],
      message: 'No path',
    });
    await renderWithProviders(<LearnScreen />);
    expect(await screen.findByTestId('learn.noLevels')).toBeTruthy();
  });

  it('still shows the skills when the dashboard fails', async () => {
    jest.spyOn(lpApi, 'dashboard').mockRejectedValue(new Error('offline'));
    await renderWithProviders(<LearnScreen />);
    expect(await screen.findByTestId('learn.nextStep')).toBeTruthy();
    expect(screen.queryByTestId('learnPath.xp')).toBeNull();
  });

  it('offers to try again when the skills fail', async () => {
    jest.spyOn(lpApi, 'paths').mockRejectedValue(new Error('offline'));
    await renderWithProviders(<LearnScreen />);
    expect(await screen.findByTestId('learn.error')).toBeTruthy();
  });
});
