import React from 'react';
import Clipboard from '@react-native-clipboard/clipboard';
import { fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { coreApi } from '@services/api/quest';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { progressApi } from '../../../api/progress.api';
import { PassportScreen } from '../PassportScreen';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    canGoBack: () => true,
  }),
}));

beforeEach(() => {
  jest.restoreAllMocks();
  mockNavigate.mockClear();
  mockGoBack.mockClear();
});

describe('PassportScreen', () => {
  // Data: ist-core /passport/me for the test student (real sample)
  it('shows only the verified record', async () => {
    await renderWithProviders(<PassportScreen />);
    expect(await screen.findByTestId('passport.id')).toHaveTextContent('P001');
    expect(screen.getByText('Test Student')).toBeTruthy();
    expect(
      screen.getByText('IST · Year 1 · CSE-A · Test Campus Pune'),
    ).toBeTruthy();
    expect(
      screen.getByTestId('passport.skill.c_programming'),
    ).toHaveTextContent('C Programming · level 2');
    // verified achievements first, then the one waiting for IST
    expect(screen.getByTestId('passport.row.a3')).toHaveTextContent(
      /Smart India Hackathon 2026 internal round: finalist/,
    );
    expect(screen.getByTestId('passport.row.a4')).toHaveTextContent(/Pending/);
    // the skill level is listed under Skills, not again as an achievement
    expect(screen.queryByTestId('passport.row.a2')).toBeNull();
    expect(screen.getByText(/Your Passport is private/)).toBeTruthy();
  });

  // Data: /passport/me/profile and /passport/me/skills (real samples)
  it('shows the profile and the skills', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await renderWithProviders(<PassportScreen />);
    expect(await screen.findByTestId('passport.headline')).toHaveTextContent(
      'First-year CSE student | Learning C and data structures',
    );
    expect(screen.getByTestId('passport.bio')).toHaveTextContent(
      /^I am in my first year/,
    );
    expect(screen.getByTestId('passport.official')).toHaveTextContent(
      /Roll number.*P001.*College.*Test Campus Pune.*Batch.*Test 2026-2030.*Semester.*Year 1.*Class.*CSE-A.*Program.*IST/,
    );
    expect(screen.getByTestId('passport.interests')).toHaveTextContent(
      /Competitive programming.*Web development.*Open source/,
    );
    expect(screen.getByTestId('passport.completeness')).toHaveTextContent(
      /80%/,
    );
    expect(screen.queryByTestId('passport.link.website')).toBeNull();
    await fireEvent.press(screen.getByTestId('passport.link.github'));
    expect(open).toHaveBeenCalledWith('https://github.com/teststudent-p001');

    expect(
      screen.getByTestId('passport.selfSkill.python'),
    ).toHaveTextContent('Python · Beginner');
    expect(screen.getByTestId('passport.selfReported')).toHaveTextContent(
      /Self-reported/,
    );
    // the verified skill opens the achievement that proves it
    await fireEvent.press(screen.getByTestId('passport.skill.c_programming'));
    expect(mockNavigate).toHaveBeenCalledWith('PassportAchievement', {
      achievementId: '2',
    });
  });

  it('opens an achievement and edits on the web', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await renderWithProviders(<PassportScreen />);
    await fireEvent.press(await screen.findByTestId('passport.row.a4'));
    expect(mockNavigate).toHaveBeenCalledWith('PassportAchievement', {
      achievementId: '4',
    });
    await fireEvent.press(screen.getByTestId('passport.edit'));
    expect(open).toHaveBeenCalledWith(expect.stringMatching(/\/passport$/));
  });

  it('still shows the record when the profile and skills fail', async () => {
    jest
      .spyOn(coreApi, 'passportProfile')
      .mockRejectedValueOnce(new Error('down'));
    jest
      .spyOn(coreApi, 'passportSkills')
      .mockRejectedValueOnce(new Error('down'));
    await renderWithProviders(<PassportScreen />);
    expect(await screen.findByTestId('passport.card')).toBeTruthy();
    expect(screen.queryByTestId('passport.profile')).toBeNull();
    expect(
      screen.getByTestId('passport.skill.c_programming'),
    ).toHaveTextContent('C Programming · level 2');
    expect(screen.queryByTestId('passport.selfReported')).toBeNull();
  });

  it('says the Passport is private instead of copying a link', async () => {
    const spy = jest.spyOn(toast, 'neutral');
    const copy = jest.spyOn(Clipboard, 'setString');
    await renderWithProviders(<PassportScreen />);
    await screen.findByTestId('passport.card');
    await fireEvent.press(screen.getByTestId('passport.copy'));
    expect(copy).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalledWith(
      expect.stringMatching(/^Your Passport is private/),
      expect.anything(),
    );
  });

  it('copies the public link and opens the Passport on the web', async () => {
    jest.spyOn(coreApi, 'passportPortfolio').mockResolvedValueOnce({
      public_enabled: true,
      slug: 'test-student',
      public_url: 'https://ist.example/passport/test-student',
      published_at: null,
      sections: [],
    });
    const spy = jest.spyOn(toast, 'success');
    const copy = jest.spyOn(Clipboard, 'setString');
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await renderWithProviders(<PassportScreen />);
    await screen.findByTestId('passport.card');
    await fireEvent.press(screen.getByTestId('passport.copy'));
    expect(copy).toHaveBeenCalledWith(
      'https://ist.example/passport/test-student',
    );
    expect(spy).toHaveBeenCalledWith('Passport link copied', expect.anything());
    await fireEvent.press(screen.getByTestId('passport.edit'));
    expect(open).toHaveBeenCalledWith(expect.stringMatching(/\/passport$/));
  });

  it('goes back to Progress', async () => {
    await renderWithProviders(<PassportScreen />);
    await fireEvent.press(screen.getByTestId('passport.back'));
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('shows an error with retry', async () => {
    jest
      .spyOn(progressApi, 'passport')
      .mockRejectedValueOnce(new Error('Network down'));
    await renderWithProviders(<PassportScreen />);
    expect(await screen.findByText("Couldn't load your Passport")).toBeTruthy();
    await fireEvent.press(screen.getByTestId('errorState.retry'));
    expect(await screen.findByTestId('passport.card')).toBeTruthy();
  });
});
