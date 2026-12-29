import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { sample } from '@services/api/quest/__samples__';
import { resetQuestMock } from '@services/api/quest/questMock';
import { openLink } from '@services/links/openLink';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { ProgramsScreen } from '../ProgramsScreen';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockCanGoBack = jest.fn(() => true);
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    canGoBack: mockCanGoBack,
  }),
}));
jest.mock('@services/links/openLink', () => ({
  ...jest.requireActual('@services/links/openLink'),
  openExternal: jest.fn(() => Promise.resolve(true)),
  openLink: jest.fn(() => Promise.resolve(true)),
}));

beforeEach(() => {
  resetQuestMock();
  mockNavigate.mockClear();
  jest.spyOn(toast, 'success').mockImplementation(() => {});
  jest.spyOn(toast, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

const openIcpc = async () => {
  await fireEvent.press(await screen.findByTestId('programs.card.icpc.open'));
  return screen.findByTestId('programs.icpc');
};

describe('ProgramsScreen', () => {
  it('goes back to where it was opened, or to the tabs from a cold link', async () => {
    await renderWithProviders(<ProgramsScreen />);
    await fireEvent.press(await screen.findByTestId('programs.back'));
    expect(mockGoBack).toHaveBeenCalledTimes(1);
    mockCanGoBack.mockReturnValueOnce(false);
    await fireEvent.press(screen.getByTestId('programs.back'));
    expect(mockNavigate).toHaveBeenCalledWith('Main');
  });

  it('lists the programs with status tags and the continue banner', async () => {
    await renderWithProviders(<ProgramsScreen />);
    expect(await screen.findByTestId('programs.card.gsoc')).toBeTruthy();
    expect(screen.getByTestId('programs.card.gsoc.tag')).toHaveTextContent(
      'Enrolled',
    );
    expect(screen.getByTestId('programs.card.icpc.tag')).toHaveTextContent(
      'Submitted',
    );
    expect(screen.getByTestId('programs.card.icpc-5.tag')).toHaveTextContent(
      'Shortlisted',
    );
    expect(screen.getByTestId('programs.card.gsoc-4.tag')).toHaveTextContent(
      '20 seats left',
    );
    // 23 Nov to 15 Feb, 15 Dec on the server clock
    expect(screen.getByTestId('programs.continue')).toHaveTextContent(
      /Week 4 of 12 · 1 of 5 milestones done/,
    );
  });

  it('cards open the Program screen: details, apply and a tap on the card', async () => {
    await renderWithProviders(<ProgramsScreen />);
    await fireEvent.press(
      await screen.findByTestId('programs.card.gsoc-4.apply'),
    );
    expect(mockNavigate).toHaveBeenCalledWith('Program', { programId: '4' });
    await fireEvent.press(screen.getByTestId('programs.card.icpc-5.details'));
    expect(mockNavigate).toHaveBeenCalledWith('Program', { programId: '5' });
    await fireEvent.press(screen.getByTestId('programs.card.gsoc'));
    expect(mockNavigate).toHaveBeenCalledWith('Program', { programId: '2' });
  });

  it('filters by audience and shows How it works and the FAQ', async () => {
    await renderWithProviders(<ProgramsScreen />);
    await screen.findByTestId('programs.card.gsoc');
    // every Quest cohort is for students
    await fireEvent.press(screen.getByTestId('programs.filter.professional'));
    expect(screen.queryByTestId('programs.card.icpc')).toBeNull();
    await fireEvent.press(screen.getByTestId('programs.filter.student'));
    expect(screen.getByTestId('programs.card.icpc')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('programs.howItWorks'));
    expect(screen.getByTestId('programs.howItWorks.panel')).toHaveTextContent(
      /No test or fee to apply/,
    );
    await fireEvent.press(screen.getByTestId('programs.faq.2'));
    expect(screen.getByTestId('programs.faq.2.answer')).toHaveTextContent(
      /no extra fee/,
    );
  });

  it('My program (GSoC): week, this week, mentor reviews, PRs, tasks', async () => {
    await renderWithProviders(<ProgramsScreen />);
    await fireEvent.press(await screen.findByTestId('programs.continue.open'));
    expect(await screen.findByTestId('programs.gsoc.week')).toHaveTextContent(
      'Week 4 of 12',
    );
    expect(screen.getByTestId('programs.gsoc.thisWeek')).toHaveTextContent(
      /Submit your weekly report.*Fix issue #214/,
    );
    expect(screen.getByTestId('programs.gsoc.progress')).toHaveTextContent(
      /4\/5.*Last review/,
    );
    expect(screen.getByTestId('program.reviews')).toHaveTextContent(
      /Good start/,
    );
    expect(screen.getByTestId('program.pr.1')).toHaveTextContent(/Merged/);
    expect(await screen.findByTestId('program.github.notSetUp')).toBeTruthy();
    // the weekly report is written on the Program screen
    await fireEvent.press(screen.getByTestId('programs.week.report'));
    expect(mockNavigate).toHaveBeenCalledWith('Program', { programId: '2' });
    await fireEvent.press(screen.getByTestId('programs.week.2'));
    expect(mockNavigate).toHaveBeenCalledWith('ProgramTask', { taskId: '2' });
    await fireEvent.press(screen.getByTestId('programs.task.1'));
    expect(mockNavigate).toHaveBeenCalledWith('ProgramTask', { taskId: '1' });
    // acknowledging the review goes to the API and shows the response
    await fireEvent.press(screen.getByTestId('program.review.1.ack'));
    expect(
      await screen.findByTestId('program.review.1.response'),
    ).toHaveTextContent(/Acknowledged/);
    await fireEvent.press(screen.getByTestId('programs.allPrograms'));
    expect(screen.getByTestId('programs.card.gsoc')).toBeTruthy();
  });

  it('ICPC: banner, stats, cohorts, teams, contests, upsolve, official events', async () => {
    await renderWithProviders(<ProgramsScreen />);
    await openIcpc();
    expect(screen.getByTestId('programs.icpc.banner')).toHaveTextContent(
      /not in the ICPC track yet/,
    );
    expect(screen.getByTestId('programs.icpc.stats')).toHaveTextContent(
      /5.*Problems solved.*0.*Hard solved.*42.9%.*First-try accuracy.*7.*Active days \(30d\)/,
    );
    expect(screen.getByTestId('programs.icpc.cohort.5')).toHaveTextContent(
      /ICPC 2027 Advanced Squad: Pune.*Shortlisted.*Season 2027 · Applications close Thu, 10 Dec.*Qualifier contest → Coach interview/,
    );
    expect(screen.getByTestId('programs.icpc.cohort.3')).toHaveTextContent(
      /Submitted/,
    );
    expect(screen.queryByTestId('programs.icpc.cohort.3.apply')).toBeNull();
    expect(screen.getByTestId('programs.icpc.team.1')).toHaveTextContent(
      /Stack Smashers.*2 members · Forming · 1 invite pending/,
    );
    expect(screen.getByTestId('programs.icpc.contest.6')).toHaveTextContent(
      /December Speed Round.*Rank #2 · solved 1/,
    );
    expect(screen.getByTestId('programs.icpc.contest.3')).toHaveTextContent(
      /Registration open/,
    );
    expect(screen.getByTestId('programs.icpc.upsolve.1')).toHaveTextContent(
      /November Warm-up · B.*Assigned · Due Thu, 17 Dec/,
    );
    expect(screen.getByTestId('programs.icpc.official.1')).toHaveTextContent(
      /2026-27 · Online preliminary · Register by Sun, 3 Jan/,
    );

    await fireEvent.press(screen.getByTestId('programs.icpc.cohort.5'));
    expect(mockNavigate).toHaveBeenCalledWith('Program', { programId: '5' });
    await fireEvent.press(screen.getByTestId('programs.icpc.contest.6'));
    expect(mockNavigate).toHaveBeenCalledWith('ContestResults', {
      contestId: '6',
    });
    await fireEvent.press(screen.getByTestId('programs.icpc.contest.2'));
    expect(mockNavigate).toHaveBeenCalledWith('ContestRoom', {
      contestId: '2',
    });
    await fireEvent.press(screen.getByTestId('programs.icpc.upsolve.1'));
    expect(mockNavigate).toHaveBeenCalledWith('CodeLab', { problemId: '5' });
    await fireEvent.press(screen.getByTestId('programs.icpc.official.1'));
    expect(openLink).toHaveBeenCalledWith('https://icpc.global/');
  });

  it('ICPC: an ICPC student gets no banner; an open cohort has Apply', async () => {
    const icpc = sample('icpc');
    icpc.is_icpc_student = true;
    icpc.cohorts[1].can_apply = true;
    // the sample's own closing date (23 Dec 2026) has passed
    icpc.cohorts[1].applications_close_at = '2099-01-01T00:00:00+00:00';
    server.use(http.get('*/quest/icpc', () => HttpResponse.json(icpc)));
    await renderWithProviders(<ProgramsScreen />);
    await openIcpc();
    expect(screen.queryByTestId('programs.icpc.banner')).toBeNull();
    await fireEvent.press(screen.getByTestId('programs.icpc.cohort.3.apply'));
    expect(mockNavigate).toHaveBeenCalledWith('Program', { programId: '3' });
  });
});
