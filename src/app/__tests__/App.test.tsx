import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  DEMO_PASSWORD,
  DEMO_USERNAME,
  resetAuthFixtures,
} from '@features/auth/__mocks__/auth.fixtures';
import { resetQuestMock } from '@services/api/quest/questMock';
import App from '../App';

beforeEach(() => {
  resetAuthFixtures();
  resetQuestMock();
});

it('shows the intro slides first, then signs in with LMS credentials, lands on Today and switches tabs', async () => {
  await render(<App />);
  // first launch: intro slides, Skip goes to Sign in
  expect(await screen.findByTestId('onboarding.screen')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('onboarding.skip'));
  expect(await screen.findByTestId('signin.screen')).toBeOnTheScreen();

  await fireEvent.changeText(
    screen.getByTestId('signin.username'),
    DEMO_USERNAME,
  );
  await fireEvent.changeText(
    screen.getByTestId('signin.password'),
    DEMO_PASSWORD,
  );
  await fireEvent.press(screen.getByTestId('signin.submit'));

  expect(await screen.findByTestId('today.screen')).toBeOnTheScreen();
  expect(await screen.findByText('Welcome Test 👋')).toBeOnTheScreen();
  // header: mentor + notification buttons light their dots once data loads
  expect(
    await screen.findByLabelText('Notifications, unread'),
  ).toBeOnTheScreen();

  for (const [tab, id] of [
    ['learn', 'skills.learn.screen'],
    ['practice', 'practice.practice.screen'],
    ['compete', 'compete.screen'],
    ['progress', 'progress.screen'],
  ]) {
    await fireEvent.press(screen.getByTestId(`tab.${tab}`));
    expect(await screen.findByTestId(id)).toBeOnTheScreen();
  }
});
