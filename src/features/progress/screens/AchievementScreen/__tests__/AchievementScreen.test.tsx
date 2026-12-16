import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { coreApi } from '@services/api/quest';
import { sample } from '@services/api/quest/__samples__';
import { setPreviewer } from '@services/links/openLink';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { AchievementScreen } from '../AchievementScreen';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
let mockId = '2';
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    canGoBack: () => true,
  }),
  useRoute: () => ({
    key: 'achievement',
    name: 'PassportAchievement',
    params: { achievementId: mockId },
  }),
}));

const preview = jest.fn(() => true);

beforeEach(() => {
  jest.restoreAllMocks();
  mockNavigate.mockClear();
  mockGoBack.mockClear();
  preview.mockClear();
  mockId = '2';
  setPreviewer(preview);
});

afterAll(() => setPreviewer(null));

describe('AchievementScreen', () => {
  // Data: GET /passport/me/achievements/2 (real sample: C level 2 from IST Quest)
  it('shows a verified skill level', async () => {
    await renderWithProviders(<AchievementScreen />);
    expect(await screen.findByText('C Programming: level 2')).toBeTruthy();
    expect(screen.getByTestId('achievement.status')).toHaveTextContent(
      'Verified',
    );
    expect(screen.getByTestId('achievement.category')).toHaveTextContent(
      'Skill level',
    );
    expect(screen.getByTestId('achievement.source')).toHaveTextContent(
      'IST Quest',
    );
    expect(screen.getByTestId('achievement.verified')).toHaveTextContent(
      '2 Dec 2026',
    );
    expect(screen.getByTestId('achievement.fact.Level')).toHaveTextContent(
      '2 · Intermediate',
    );
    expect(screen.getByTestId('achievement.fact.Framework')).toHaveTextContent(
      '2026.1',
    );
    // the source record is plain text, not the raw server label
    expect(screen.getByTestId('achievement.evidence.2')).toHaveTextContent(
      'Recorded by IST Quest',
    );
    expect(screen.queryByText(/skill:c_programming/)).toBeNull();
    expect(screen.queryByTestId('achievement.reviews')).toBeNull();
    // history is collapsed until tapped
    expect(screen.queryByTestId('achievement.history.1')).toBeNull();
    await fireEvent.press(screen.getByTestId('achievement.history.toggle'));
    expect(screen.getByTestId('achievement.history.1')).toHaveTextContent(
      /Revision 1.*2 Dec 2026.*Added automatically/,
    );
  });

  it('asks for corrections on the web', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await renderWithProviders(<AchievementScreen />);
    await fireEvent.press(await screen.findByTestId('achievement.web'));
    expect(open).toHaveBeenCalledWith(expect.stringMatching(/\/passport$/));
  });

  it('opens an uploaded file in the in-app viewer', async () => {
    mockId = '4';
    await renderWithProviders(<AchievementScreen />);
    expect(
      await screen.findByText('Technical lead, CodeChef Campus Chapter'),
    ).toBeTruthy();
    expect(screen.getByTestId('achievement.status')).toHaveTextContent(
      'Submitted',
    );
    expect(screen.getByTestId('achievement.dates')).toHaveTextContent(
      'From 5 Oct 2026',
    );
    expect(screen.getByTestId('achievement.role')).toHaveTextContent(
      'Technical lead',
    );
    expect(screen.getByTestId('achievement.evidence.90')).toHaveTextContent(
      /Certificate.*certificate\.pdf · 47 KB/,
    );
    await fireEvent.press(screen.getByTestId('achievement.evidence.90'));
    expect(preview).toHaveBeenCalledWith({
      url: expect.stringMatching(/^data:application\/pdf;base64,JVBERi0/),
      kind: 'pdf',
      title: 'Certificate',
    });
    expect(screen.getByTestId('achievement.web')).toBeTruthy();
  });

  it('opens link evidence and shows reviews', async () => {
    const base = sample('passportAchievement');
    jest.spyOn(coreApi, 'passportAchievement').mockResolvedValueOnce({
      ...base,
      evidence: [
        {
          id: 91,
          kind: 'link',
          label: 'Results page',
          url: 'https://club.example/results',
          file_name: null,
          mime: null,
          size_bytes: null,
          scan_status: 'not_applicable',
          created_at: base.created_at,
        },
      ],
      reviews: [
        {
          decision: 'approved',
          note: 'Checked with the club.',
          created_at: '2026-12-02T10:30:00Z',
        },
      ],
      can_edit: false,
      can_request_correction: false,
    });
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await renderWithProviders(<AchievementScreen />);
    expect(await screen.findByTestId('achievement.reviews')).toHaveTextContent(
      /Approved.*2 Dec 2026.*Checked with the club\./,
    );
    expect(screen.queryByTestId('achievement.web')).toBeNull();
    await fireEvent.press(screen.getByTestId('achievement.evidence.91'));
    expect(open).toHaveBeenCalledWith('https://club.example/results');
  });

  it('says when a file cannot be loaded', async () => {
    mockId = '4';
    jest
      .spyOn(coreApi, 'passportEvidenceFile')
      .mockRejectedValueOnce(new Error('down'));
    const err = jest.spyOn(toast, 'error');
    await renderWithProviders(<AchievementScreen />);
    await fireEvent.press(await screen.findByTestId('achievement.evidence.90'));
    expect(err).toHaveBeenCalledWith(
      "Couldn't load the file. Try again.",
      expect.anything(),
    );
    expect(preview).not.toHaveBeenCalled();
  });

  it('shows an error with retry, and goes back', async () => {
    mockId = '999';
    await renderWithProviders(<AchievementScreen />);
    expect(
      await screen.findByText("Couldn't load this achievement"),
    ).toBeTruthy();
    await fireEvent.press(screen.getByTestId('achievement.back'));
    expect(mockGoBack).toHaveBeenCalled();
  });
});
