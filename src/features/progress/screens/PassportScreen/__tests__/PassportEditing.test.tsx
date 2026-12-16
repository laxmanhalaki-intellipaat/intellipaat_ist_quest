import React from 'react';
import Clipboard from '@react-native-clipboard/clipboard';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { coreApi } from '@services/api/quest';
import { resetQuestMock } from '@services/api/quest/questMock';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { PassportScreen } from '../PassportScreen';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: jest.fn(),
    canGoBack: () => true,
    addListener: () => () => undefined,
  }),
}));

beforeEach(() => {
  jest.restoreAllMocks();
  mockNavigate.mockClear();
});
afterEach(() => resetQuestMock());

// The mock answers PATCH /passport/me/profile, PUT …/skills, PUT …/portfolio
// and POST …/achievements like the server (same bodies as the web app).
describe('Passport editing', () => {
  it('edits the profile and the self-reported skills', async () => {
    const saveProfile = jest.spyOn(coreApi, 'updatePassportProfile');
    const saveSkills = jest.spyOn(coreApi, 'savePassportSkills');
    const ok = jest.spyOn(toast, 'success');
    await renderWithProviders(<PassportScreen />);
    await screen.findByTestId('passport.card');
    await fireEvent.press(screen.getByTestId('passport.edit'));

    const headline = await screen.findByTestId('passport.editProfile.headline');
    expect(headline.props.value).toBe(
      'First-year CSE student | Learning C and data structures',
    );
    await fireEvent.changeText(headline, 'CSE student who builds web apps');
    await fireEvent.changeText(
      screen.getByTestId('passport.editProfile.website'),
      'my-site.dev',
    );
    await fireEvent.changeText(
      screen.getByTestId('passport.editProfile.skills'),
      'Python, Git & GitHub, React',
    );
    await fireEvent.press(screen.getByTestId('passport.editProfile.save'));
    // a link must be a full https link
    expect(
      screen.getByTestId('passport.editProfile.website.error'),
    ).toHaveTextContent('Use a full link starting with https://');
    expect(saveProfile).not.toHaveBeenCalled();

    await fireEvent.changeText(
      screen.getByTestId('passport.editProfile.website'),
      'https://my-site.dev',
    );
    await fireEvent.press(screen.getByTestId('passport.editProfile.save'));
    await waitFor(() =>
      expect(ok).toHaveBeenCalledWith(
        'Passport profile saved',
        expect.anything(),
      ),
    );
    expect(saveProfile).toHaveBeenCalledWith({
      headline: 'CSE student who builds web apps',
      bio: expect.stringMatching(/^I am in my first year/),
      interests: ['Competitive programming', 'Web development', 'Open source'],
      links: {
        github: 'https://github.com/teststudent-p001',
        linkedin: 'https://www.linkedin.com/in/teststudent-p001',
        website: 'https://my-site.dev',
        portfolio: [],
      },
      expected_version: 2,
    });
    // kept skills keep their level label; new ones have none
    expect(saveSkills).toHaveBeenCalledWith([
      { name: 'Python', level_label: 'Beginner' },
      { name: 'Git & GitHub', level_label: 'Intermediate' },
      { name: 'React', level_label: '' },
    ]);
    expect(await screen.findByTestId('passport.headline')).toHaveTextContent(
      'CSE student who builds web apps',
    );
    expect(screen.getByTestId('passport.selfSkill.react')).toBeTruthy();
  });

  it('adds an achievement as a draft and opens it', async () => {
    const create = jest.spyOn(coreApi, 'createPassportAchievement');
    await renderWithProviders(<PassportScreen />);
    await screen.findByTestId('passport.card');
    await fireEvent.press(screen.getByTestId('passport.add'));
    // only categories with the plain form (no startup / open source / award)
    expect(
      await screen.findByTestId('achievementForm.category.hackathon'),
    ).toBeTruthy();
    expect(screen.queryByTestId('achievementForm.category.startup')).toBeNull();
    expect(screen.queryByTestId('achievementForm.category.skill_level')).toBeNull();

    await fireEvent.press(screen.getByTestId('achievementForm.save'));
    expect(screen.getByText('Choose a category')).toBeTruthy();
    expect(screen.getByTestId('achievementForm.title.error')).toHaveTextContent(
      'Add a title',
    );

    await fireEvent.press(
      screen.getByTestId('achievementForm.category.hackathon'),
    );
    await fireEvent.changeText(
      screen.getByTestId('achievementForm.title'),
      'Campus Hack 2026: winner',
    );
    await fireEvent.press(screen.getByTestId('achievementForm.outcome.winner'));
    await fireEvent.changeText(
      screen.getByTestId('achievementForm.start'),
      '2026-12-05',
    );
    await fireEvent.changeText(
      screen.getByTestId('achievementForm.end'),
      '2026-12-01',
    );
    await fireEvent.changeText(
      screen.getByTestId('achievementForm.link'),
      'https://hack.example/results',
    );
    await fireEvent.press(screen.getByTestId('achievementForm.save'));
    expect(screen.getByTestId('achievementForm.end.error')).toHaveTextContent(
      'The end date is before the start date',
    );

    await fireEvent.changeText(
      screen.getByTestId('achievementForm.end'),
      '2026-12-06',
    );
    await fireEvent.press(screen.getByTestId('achievementForm.save'));
    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith('PassportAchievement', {
        achievementId: expect.any(String),
      }),
    );
    expect(create).toHaveBeenCalledWith({
      category: 'hackathon',
      title: 'Campus Hack 2026: winner',
      issuer: '',
      start_date: '2026-12-05',
      end_date: '2026-12-06',
      student_role: '',
      description: '',
      contribution: '',
      outcome_type: 'winner',
      links: ['https://hack.example/results'],
    });
  });

  it('turns the public page on, then copies the link', async () => {
    const save = jest.spyOn(coreApi, 'savePassportPortfolio');
    const copy = jest.spyOn(Clipboard, 'setString');
    await renderWithProviders(<PassportScreen />);
    await screen.findByTestId('passport.card');
    expect(screen.getByTestId('passport.public')).toHaveTextContent(
      /Off: only you can see your Passport/,
    );
    await fireEvent(
      screen.getByTestId('passport.public.switch'),
      'valueChange',
      true,
    );
    await waitFor(() =>
      expect(screen.getByTestId('passport.public')).toHaveTextContent(
        /On: anyone with the link/,
      ),
    );
    expect(save).toHaveBeenCalledWith({
      public_enabled: true,
      slug: '',
      sections: ['about', 'links', 'achievements', 'skills'],
      expected_version: 2,
    });
    await fireEvent.press(screen.getByTestId('passport.copy'));
    expect(copy).toHaveBeenCalledWith(
      'https://tlms.intellipaat.com/ist/p/test-student',
    );
  });
});
