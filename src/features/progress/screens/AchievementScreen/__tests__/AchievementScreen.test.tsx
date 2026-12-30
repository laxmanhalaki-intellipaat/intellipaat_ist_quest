import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { coreApi } from '@services/api/quest';
import { sample } from '@services/api/quest/__samples__';
import { resetQuestMock } from '@services/api/quest/questMock';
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

afterEach(() => resetQuestMock());
afterAll(() => setPreviewer(null));

/** A new draft in the mock (POST /passport/me/achievements); returns its id. */
async function newDraft() {
  const d = await coreApi.createPassportAchievement({
    category: 'hackathon',
    title: 'Campus Hack 2026: winner',
    issuer: 'IST Pune',
    start_date: '2026-12-05',
    end_date: '2026-12-06',
    student_role: '',
    description: '',
    contribution: '',
    outcome_type: 'winner',
  });
  return String(d.id);
}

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

  it('asks IST to correct a verified achievement', async () => {
    const ask = jest.spyOn(coreApi, 'requestPassportCorrection');
    const ok = jest.spyOn(toast, 'success');
    await renderWithProviders(<AchievementScreen />);
    // verified facts can't be edited
    expect(await screen.findByTestId('achievement.correction')).toBeTruthy();
    expect(screen.queryByTestId('achievement.edit')).toBeNull();
    expect(screen.queryByTestId('achievement.submit')).toBeNull();
    await fireEvent.press(screen.getByTestId('achievement.correction'));
    const input = await screen.findByTestId(
      'achievement.correctionSheet.input',
    );
    await fireEvent.changeText(input, 'Wrong');
    await fireEvent.press(
      screen.getByTestId('achievement.correctionSheet.send'),
    );
    expect(
      screen.getByTestId('achievement.correctionSheet.input.error'),
    ).toHaveTextContent('Write at least 10 characters');
    await fireEvent.changeText(input, 'The level should be 3, not 2.');
    await fireEvent.press(
      screen.getByTestId('achievement.correctionSheet.send'),
    );
    await waitFor(() =>
      expect(ok).toHaveBeenCalledWith(
        'Correction requested. IST will review it.',
        expect.anything(),
      ),
    );
    expect(ask).toHaveBeenCalledWith('2', 'The level should be 3, not 2.');
  });

  it('adds proof to a draft, then sends it to IST', async () => {
    mockId = await newDraft();
    const submit = jest.spyOn(coreApi, 'submitPassportAchievement');
    await renderWithProviders(<AchievementScreen />);
    expect(await screen.findByTestId('achievement.status')).toHaveTextContent(
      'Draft',
    );
    expect(screen.getByText('No evidence added.')).toBeTruthy();

    // add a link: it must be https
    await fireEvent.press(screen.getByTestId('achievement.addLink'));
    const link = await screen.findByTestId('achievement.linkSheet.input');
    await fireEvent.changeText(link, 'hack.example/results');
    await fireEvent.press(screen.getByTestId('achievement.linkSheet.send'));
    expect(
      screen.getByTestId('achievement.linkSheet.input.error'),
    ).toHaveTextContent('Use a full link starting with https://');
    await fireEvent.changeText(link, 'https://hack.example/results');
    await fireEvent.press(screen.getByTestId('achievement.linkSheet.send'));
    expect(await screen.findByText('hack.example/results')).toBeTruthy();

    // send: the declaration has to be ticked
    await fireEvent.press(screen.getByTestId('achievement.submit'));
    const send = await screen.findByTestId('achievement.submitSheet.send');
    expect(screen.queryByTestId('achievement.submitSheet.noProof')).toBeNull();
    expect(send).toBeDisabled();
    await fireEvent.press(screen.getByTestId('achievement.submitSheet.agree'));
    await fireEvent.press(screen.getByTestId('achievement.submitSheet.send'));
    await waitFor(() =>
      expect(screen.getByTestId('achievement.status')).toHaveTextContent(
        'Submitted',
      ),
    );
    expect(submit).toHaveBeenCalledWith(mockId, 1);
    // sent: no more editing
    expect(screen.queryByTestId('achievement.submit')).toBeNull();
    expect(screen.queryByTestId('achievement.addLink')).toBeNull();
  });

  it('edits and removes proof from a draft', async () => {
    mockId = await newDraft();
    await coreApi.addPassportEvidence(mockId, {
      kind: 'url',
      url: 'https://hack.example/old',
    });
    const update = jest.spyOn(coreApi, 'updatePassportAchievement');
    await renderWithProviders(<AchievementScreen />);
    expect(await screen.findByText('hack.example/old')).toBeTruthy();
    const row = screen.getByText('hack.example/old');
    expect(row).toBeTruthy();
    const remove = screen.getAllByLabelText('Remove hack.example/old')[0];
    await fireEvent.press(remove);
    await waitFor(() =>
      expect(screen.queryByText('hack.example/old')).toBeNull(),
    );

    await fireEvent.press(screen.getByTestId('achievement.edit'));
    const title = await screen.findByTestId('achievementForm.title');
    expect(title.props.value).toBe('Campus Hack 2026: winner');
    // no category choice when editing
    expect(screen.queryByTestId('achievementForm.category')).toBeNull();
    await fireEvent.changeText(title, 'Campus Hack 2026: first place');
    await fireEvent.press(screen.getByTestId('achievementForm.save'));
    expect(
      await screen.findByText('Campus Hack 2026: first place'),
    ).toBeTruthy();
    expect(update).toHaveBeenCalledWith(
      mockId,
      expect.objectContaining({
        title: 'Campus Hack 2026: first place',
        expected_version: 1,
      }),
    );
  });

  it('withdraws a draft and goes back', async () => {
    mockId = await newDraft();
    await renderWithProviders(<AchievementScreen />);
    await fireEvent.press(await screen.findByTestId('achievement.withdraw'));
    await fireEvent.press(
      screen.getByTestId('achievement.withdrawDialog.confirm'),
    );
    await waitFor(() => expect(mockGoBack).toHaveBeenCalled());
    await expect(coreApi.passportAchievement(mockId)).rejects.toBeTruthy();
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
    // the mock lets this one be edited; it has proof, so no warning
    expect(screen.getByTestId('achievement.edit')).toBeTruthy();
  });

  it('opens link evidence and shows reviews', async () => {
    const base = sample('passportAchievement');
    jest.spyOn(coreApi, 'passportAchievement').mockResolvedValueOnce({
      ...base,
      evidence: [
        {
          id: 91,
          kind: 'url',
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
          decision: 'approve',
          reason: 'Checked with the club.',
          decided_at: '2026-12-02T10:30:00Z',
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
