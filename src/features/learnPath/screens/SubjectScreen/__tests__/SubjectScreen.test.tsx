import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { resetQuestMock } from '@services/api/quest/questMock';
import { renderWithProviders } from '@test/renderWithProviders';
import { SubjectScreen } from '../SubjectScreen';

const mockNavigate = jest.fn();
let mockParams: { subjectId: string; pathId?: number };
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: jest.fn(),
    canGoBack: () => true,
  }),
  useRoute: () => ({ params: mockParams }),
}));

beforeEach(() => {
  resetQuestMock();
  mockNavigate.mockClear();
  mockParams = { subjectId: '1', pathId: 1 };
});

// Data: the real /lp/journey/1 sample
describe('SubjectScreen', () => {
  it('shows levels and exercises with status', async () => {
    await renderWithProviders(<SubjectScreen />);
    expect(await screen.findByText('Python Foundations')).toBeTruthy();
    expect(screen.getByTestId('lpSubject.level.beginner')).toHaveTextContent(
      /Getting started.*3 of 4 done/,
    );
    expect(screen.getByTestId('lpSubject.ex.1')).toHaveTextContent(
      /Welcome to Python.*Video · ~20 min · 25 XP.*Done/,
    );
    expect(screen.getByTestId('lpSubject.ex.3')).toHaveTextContent(
      /Quiz · ~10 min · 48 \/ 60 XP/,
    );
    expect(screen.getByTestId('lpSubject.ex.4')).toHaveTextContent(
      /Not started/,
    );
    expect(
      screen.getByTestId('lpSubject.level.intermediate.lock'),
    ).toHaveTextContent('Complete all Getting started exercises first');
    expect(screen.getByTestId('lpSubject.ex.5')).toHaveTextContent(/Locked/);

    await fireEvent.press(screen.getByTestId('lpSubject.ex.5'));
    expect(mockNavigate).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('lpSubject.ex.4'));
    expect(mockNavigate).toHaveBeenCalledWith('LearnExercise', {
      exerciseId: '4',
      pathId: 1,
    });
  });

  it('shows the server message for a locked subject', async () => {
    mockParams = { subjectId: '2', pathId: 1 };
    await renderWithProviders(<SubjectScreen />);
    expect(await screen.findByTestId('lpSubject.locked')).toHaveTextContent(
      /This subject is locked.*Complete "Python Foundations" first/,
    );
  });
});
