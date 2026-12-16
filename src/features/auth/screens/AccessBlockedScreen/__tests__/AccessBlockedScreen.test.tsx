import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { questApi } from '@services/api/quest';
import { sample } from '@services/api/quest/__samples__';
import { renderWithProviders } from '@test/renderWithProviders';
import { AccessBlockedScreen } from '../AccessBlockedScreen';

const blocked = {
  ...sample('accessRequest'),
  access: { allowed: false, reason: 'qst_no_access', message: null },
  can_request: true,
};

afterEach(() => jest.restoreAllMocks());

describe('AccessBlockedScreen: "Ask my campus office"', () => {
  it('sends the request, then shows it as pending', async () => {
    jest.spyOn(questApi, 'accessRequest').mockResolvedValueOnce(blocked);
    const send = jest.spyOn(questApi, 'requestAccess');
    await renderWithProviders(<AccessBlockedScreen />);
    const ask = await screen.findByTestId('blocked.contactOffice');
    expect(ask).toHaveTextContent('Ask my campus office');
    await fireEvent.press(ask);
    expect(send).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('blocked.contactOffice')).toHaveTextContent(
      'Request sent',
    );
    expect(screen.getByTestId('blocked.contactOffice')).toBeDisabled();
    expect(screen.getByTestId('blocked.request')).toHaveTextContent(
      /^Sent \d+ \w+\. Your campus office will reply/,
    );
  });

  it('after a decline: the reason and when to ask again, no button', async () => {
    jest.spyOn(questApi, 'accessRequest').mockResolvedValue({
      ...blocked,
      request: {
        id: 3,
        status: 'declined',
        note: null,
        decision_note: 'Your class starts Quest next semester',
        created_at: '2026-12-10T05:00:00+00:00',
        decided_at: '2026-12-11T05:00:00+00:00',
      },
      can_request: false,
      can_request_again_at: '2026-12-18T05:00:00+00:00',
    });
    await renderWithProviders(<AccessBlockedScreen />);
    expect(await screen.findByTestId('blocked.request')).toHaveTextContent(
      'Your campus office declined the last request: Your class starts Quest next semester. You can ask again on 18 Dec 2026.',
    );
    expect(screen.queryByTestId('blocked.contactOffice')).toBeNull();
  });
});
