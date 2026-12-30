import React from 'react';
import {
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { sample } from '@services/api/quest/__samples__';
import { resetQuestMock } from '@services/api/quest/questMock';
import { openExternal } from '@services/links/openLink';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { ProgramDetailScreen } from '../ProgramDetailScreen';

let mockParams = { programId: '2' };
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: mockGoBack }),
  useRoute: () => ({ params: mockParams }),
}));
jest.mock('@services/links/openLink', () => ({
  ...jest.requireActual('@services/links/openLink'),
  openExternal: jest.fn(() => Promise.resolve(true)),
  openLink: jest.fn(() => Promise.resolve(true)),
}));

beforeEach(() => {
  resetQuestMock();
  mockParams = { programId: '2' };
  jest.spyOn(toast, 'success').mockImplementation(() => {});
  jest.spyOn(toast, 'neutral').mockImplementation(() => {});
  jest.spyOn(toast, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

const open = async (programId: string) => {
  mockParams = { programId };
  await renderWithProviders(<ProgramDetailScreen />);
  await screen.findByTestId('program.head');
};

describe('ProgramDetailScreen', () => {
  describe('GSoC mentee (program 2)', () => {
    it('shows the header, mentor, milestones, reports, review, PRs and GitHub', async () => {
      await open('2');
      expect(screen.getByTestId('program.head')).toHaveTextContent(
        /Open Source Mentorship: Pune Winter 2026/,
      );
      expect(screen.getByTestId('program.status')).toHaveTextContent('Active');
      expect(screen.getByTestId('program.about')).toHaveTextContent(
        /23 Nov 2026 to 15 Feb 2027/,
      );
      expect(screen.getByTestId('program.mentor')).toHaveTextContent(
        /Ethan External Mentor/,
      );
      expect(screen.getByTestId('program.milestone.2')).toHaveTextContent(
        /Fix two beginner issues.*In progress/,
      );
      expect(screen.getByTestId('program.review.1.rating')).toHaveTextContent(
        '4/5',
      );
      expect(screen.getByTestId('program.pr.1')).toHaveTextContent(
        /ist-demo\/events-core#231.*Merged/,
      );
      // GitHub isn't configured on the test server
      expect(
        await screen.findByTestId('program.github.notSetUp'),
      ).toHaveTextContent(/GitHub connection isn't set up on the server yet/);
      // no application form: already a mentee
      expect(screen.queryByTestId('program.apply')).toBeNull();
      await fireEvent.press(screen.getByTestId('program.back'));
      expect(mockGoBack).toHaveBeenCalled();
    });

    it('Connect GitHub opens the page the server sends', async () => {
      server.use(
        http.get('*/wp-json/ist/v1/me/github', () =>
          HttpResponse.json({ ...sample('github'), configured: true }),
        ),
      );
      await open('2');
      await fireEvent.press(
        await screen.findByTestId('program.github.connect'),
      );
      await waitFor(() =>
        expect(openExternal).toHaveBeenCalledWith(
          'https://github.com/login/oauth/authorize?client_id=demo',
        ),
      );
    });

    it('submits a weekly report for the current week', async () => {
      await open('2');
      // week 51 has no report: the form shows
      await fireEvent.press(screen.getByTestId('program.report.submit'));
      expect(screen.getByTestId('program.report.error')).toHaveTextContent(
        'Say what you did and what is next.',
      );
      await fireEvent.changeText(
        screen.getByTestId('program.report.done'),
        'Fixed the UTC test',
      );
      await fireEvent.changeText(
        screen.getByTestId('program.report.next'),
        'Pick the second issue',
      );
      await fireEvent.changeText(
        screen.getByTestId('program.report.hours'),
        '6',
      );
      await fireEvent.press(screen.getByTestId('program.report.submit'));
      expect(toast.success).toHaveBeenCalledWith(
        'Report sent. Your mentor will review it',
      );
      expect(
        await screen.findByTestId('program.report.status'),
      ).toHaveTextContent('Submitted');
      expect(screen.getByTestId('program.reports')).toHaveTextContent(
        /Fixed the UTC test/,
      );
      expect(screen.queryByTestId('program.report.form')).toBeNull();
    });

    it('edits the report of an earlier week', async () => {
      await open('2');
      await fireEvent.press(
        screen.getByTestId('program.reports.week.2026-W50'),
      );
      expect(screen.getByTestId('program.report.1')).toHaveTextContent(
        /issue #214/,
      );
      await fireEvent.press(screen.getByTestId('program.report.edit'));
      expect(screen.getByTestId('program.report.hours').props.value).toBe(
        '7.5',
      );
      await fireEvent.changeText(
        screen.getByTestId('program.report.next'),
        'Move the helper',
      );
      await fireEvent.press(screen.getByTestId('program.report.submit'));
      expect(await screen.findByText('Move the helper')).toBeTruthy();
    });

    it('adds a pull request: checks the link, handles a taken PR', async () => {
      await open('2');
      await fireEvent.press(screen.getByTestId('program.prs.add'));
      await fireEvent.changeText(
        screen.getByTestId('program.prs.url'),
        'github.com/ist-demo/x/pull/1',
      );
      await fireEvent.press(screen.getByTestId('program.prs.submit'));
      expect(screen.getByTestId('program.prs.error')).toHaveTextContent(
        'Paste a link like https://github.com/owner/repo/pull/12.',
      );
      // the mock answers 409 qst_pr_taken for this one
      await fireEvent.changeText(
        screen.getByTestId('program.prs.url'),
        'https://github.com/taken/repo/pull/3',
      );
      await fireEvent.press(screen.getByTestId('program.prs.submit'));
      expect(
        await screen.findByText(
          'Another student has already added this pull request.',
        ),
      ).toBeTruthy();
      await fireEvent.changeText(
        screen.getByTestId('program.prs.url'),
        'https://github.com/ist-demo/events-core/pull/240',
      );
      await fireEvent.changeText(
        screen.getByTestId('program.prs.title'),
        'Fix UTC dates',
      );
      await fireEvent.press(screen.getByTestId('program.prs.submit'));
      expect(toast.success).toHaveBeenCalledWith(
        'Added. Waiting for your mentor to check it',
      );
      const added = await screen.findByText('Fix UTC dates');
      expect(added).toBeTruthy();
      expect(screen.getByText('Pending check')).toBeTruthy();
      expect(screen.queryByTestId('program.prs.form')).toBeNull();
    });

    it('opens a pull request in the browser', async () => {
      await open('2');
      await fireEvent.press(screen.getByTestId('program.pr.1'));
      expect(openExternal).toHaveBeenCalledWith(
        'https://github.com/ist-demo/events-core/pull/231',
      );
    });

    it('responds to a review: dispute needs text, then shows the response', async () => {
      await open('2');
      await fireEvent.press(screen.getByTestId('program.review.1.dispute'));
      await fireEvent.press(screen.getByTestId('program.review.1.send'));
      expect(screen.getByTestId('program.review.1.error')).toHaveTextContent(
        'Say why you disagree.',
      );
      await fireEvent.changeText(
        screen.getByTestId('program.review.1.text'),
        'The PR was opened as a draft on day one.',
      );
      await fireEvent.press(screen.getByTestId('program.review.1.send'));
      const response = await screen.findByTestId('program.review.1.response');
      expect(response).toHaveTextContent(/You disputed this review/);
      expect(response).toHaveTextContent(/opened as a draft on day one/);
      expect(screen.queryByTestId('program.review.1.ack')).toBeNull();
    });

    it('acknowledges a review', async () => {
      await open('2');
      await fireEvent.press(screen.getByTestId('program.review.1.ack'));
      expect(
        await screen.findByTestId('program.review.1.response'),
      ).toHaveTextContent(/Acknowledged/);
      expect(toast.success).toHaveBeenCalledWith('Response sent');
    });
  });

  describe('open program (program 4)', () => {
    it('requires every answer, then sends the application', async () => {
      await open('4');
      const form = screen.getByTestId('program.apply');
      expect(form).toHaveTextContent(/Which open-source project/);
      await fireEvent.changeText(
        screen.getByTestId('program.apply.answer.0'),
        'Django, I use it at work',
      );
      await fireEvent.press(screen.getByTestId('program.apply.send'));
      expect(screen.getByTestId('program.apply.error')).toHaveTextContent(
        'Answer every question.',
      );
      expect(screen.getByTestId('program.apply.answer.1.error')).toBeTruthy();
      expect(screen.queryByTestId('program.apply.answer.0.error')).toBeNull();

      await fireEvent.changeText(
        screen.getByTestId('program.apply.answer.1'),
        'github.com/me/csv-tool',
      );
      await fireEvent.press(screen.getByTestId('program.apply.send'));
      expect(toast.success).toHaveBeenCalledWith('Application sent');
      expect(
        await screen.findByTestId('program.application.status'),
      ).toHaveTextContent('Submitted');
      const app = screen.getByTestId('program.application');
      expect(within(app).getByText('Django, I use it at work')).toBeTruthy();
      expect(screen.queryByTestId('program.apply')).toBeNull();
      // not a mentee: no mentee sections
      expect(screen.queryByTestId('program.reports')).toBeNull();
    });

    it('shows the server error when applications have closed', async () => {
      server.use(
        http.post('*/quest/programs/4/apply', () =>
          HttpResponse.json(
            { code: 'qst_closed', message: 'Closed.', data: { status: 409 } },
            { status: 409 },
          ),
        ),
      );
      await open('4');
      await fireEvent.changeText(
        screen.getByTestId('program.apply.answer.0'),
        'a',
      );
      await fireEvent.changeText(
        screen.getByTestId('program.apply.answer.1'),
        'b',
      );
      await fireEvent.press(screen.getByTestId('program.apply.send'));
      expect(
        await screen.findByTestId('program.apply.error'),
      ).toHaveTextContent('Applications for this program have closed.');
    });
  });

  describe('ICPC shortlisted (program 5)', () => {
    it('shows stages, my answers and the empty interview card', async () => {
      await open('5');
      expect(screen.getByTestId('program.status')).toHaveTextContent(
        'Screening',
      );
      expect(screen.getByTestId('program.stages.list.0')).toHaveTextContent(
        /Qualifier contest.*Results published/,
      );
      expect(screen.getByTestId('program.stages.list.1')).toHaveTextContent(
        /Coach interview.*Open/,
      );
      expect(
        screen.getByTestId('program.application.status'),
      ).toHaveTextContent('Shortlisted');
      expect(screen.getByTestId('program.application')).toHaveTextContent(
        /Dynamic programming on trees and segment trees/,
      );
      expect(
        await screen.findByTestId('program.interview.empty'),
      ).toHaveTextContent(
        "No interview slots yet. You'll get a notification when the coach adds them.",
      );
      expect(screen.getByTestId('program.interview')).toHaveTextContent(
        /Book by Fri, 25 Dec/,
      );
      expect(screen.queryByTestId('program.apply')).toBeNull();
      expect(screen.queryByTestId('program.prs')).toBeNull();
    });

    it('books a slot; a full slot shows the error', async () => {
      const interview = sample('interview');
      interview.slots = [
        {
          id: 11,
          starts_at: '2026-12-22T10:00:00+00:00',
          mode: 'online',
          seats_left: 1,
        },
      ];
      server.use(
        http.get('*/quest/icpc/cohorts/5/interview', () =>
          HttpResponse.json(interview),
        ),
      );
      await open('5');
      await fireEvent.press(
        await screen.findByTestId('program.interview.slot.11.book'),
      );
      // the shared mock answers 409 qst_slot_full
      expect(
        await screen.findByTestId('program.interview.error'),
      ).toHaveTextContent('That slot has just filled up. Pick another one.');
    });
  });

  it('shows an error for an unknown program', async () => {
    mockParams = { programId: '999' };
    await renderWithProviders(<ProgramDetailScreen />);
    expect(await screen.findByTestId('program.error')).toBeTruthy();
  });
});
