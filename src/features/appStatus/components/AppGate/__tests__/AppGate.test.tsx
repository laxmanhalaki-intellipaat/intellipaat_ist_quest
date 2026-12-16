import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking, Text } from 'react-native';
import { storage } from '@services/storage/mmkv';
import { istFail, istRoute } from '@test/msw/ist';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { buildAppConfigDto } from '../../../__mocks__/appStatus.fixtures';
import { AppGate } from '../AppGate';

jest.mock('../../../utils/appInfo', () => ({
  getAppInfo: () => ({ platform: 'android', version: '1.2.0', build: 41 }),
}));

/** Android: current 47, stable `stable`; optional edit of the dto */
function serve(
  stable: number,
  edit: (d: ReturnType<typeof buildAppConfigDto>) => void = () => {},
) {
  const dto = buildAppConfigDto();
  dto.platforms!.android!.current = { version: '1.3.1', build: 47 };
  dto.platforms!.android!.min_stable = { version: '1.2.0', build: stable };
  edit(dto);
  server.use(istRoute('ist_app', 'getAppConfig', () => dto));
}

const render = () =>
  renderWithProviders(
    <AppGate>
      <Text>App content</Text>
    </AppGate>,
    { withNavigation: false },
  );

describe('AppGate', () => {
  beforeEach(() => storage.clearAll());

  it('shows nothing extra when the build is up to date', async () => {
    serve(40, d => {
      d.platforms!.android!.current = { version: '1.2.0', build: 41 };
    });
    await render();
    expect(screen.getByText('App content')).toBeOnTheScreen();
    await waitFor(() =>
      expect(storage.getString('appStatus.config')).toBeTruthy(),
    );
    expect(screen.queryByTestId('appStatus.update')).toBeNull();
    expect(screen.queryByTestId('appStatus.force')).toBeNull();
  });

  it('forces an update below the stable build; Update Now opens the store', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    serve(45);
    await render();
    expect(await screen.findByText('Time for an Update!')).toBeOnTheScreen();
    expect(screen.queryByTestId('appStatus.force.secondary')).toBeNull(); // no way out
    await fireEvent.press(screen.getByText('Update Now'));
    expect(open).toHaveBeenCalledWith(
      'https://play.google.com/store/apps/details?id=com.intellipaat.myist',
    );
  });

  it('suggests an update; Maybe Later hides it and keeps it hidden', async () => {
    serve(40);
    await render();
    expect(await screen.findByText('Something New is Here!')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Maybe Later'));
    expect(screen.queryByTestId('appStatus.update')).toBeNull();
    expect(storage.getString('appStatus.updateLater')).toContain('"build":47');

    // next launch (same config): still snoozed
    await screen.unmount();
    await render();
    await waitFor(() =>
      expect(screen.getByText('App content')).toBeOnTheScreen(),
    );
    expect(screen.queryByTestId('appStatus.update')).toBeNull();
  });

  it('shows maintenance with the API copy and "Back by", and Try Again re-checks', async () => {
    serve(40, d => {
      d.platforms!.android!.maintenance = {
        enabled: true,
        title: 'Scheduled maintenance',
        message: 'Back by 1 AM.',
        starts_at: null,
        ends_at: '2099-01-01T01:00:00+05:30',
        bypass_user_ids: [],
      };
    });
    await render();
    expect(await screen.findByText('Scheduled maintenance')).toBeOnTheScreen();
    expect(screen.getByTestId('appStatus.maintenance.note')).toHaveTextContent(
      /^Back by /,
    );

    serve(40, d => {
      d.platforms!.android!.current = { version: '1.2.0', build: 41 };
    }); // maintenance over
    await fireEvent.press(screen.getByText('Try Again'));
    await waitFor(() =>
      expect(screen.queryByTestId('appStatus.maintenance')).toBeNull(),
    );
  });

  it('uses the design copy when the API sends no maintenance text', async () => {
    serve(40, d => {
      d.platforms!.android!.maintenance!.enabled = true;
    });
    await render();
    expect(
      await screen.findByText("We're Making Things Better!"),
    ).toBeOnTheScreen();
  });

  it('lets the user in when the config call fails and nothing is saved', async () => {
    server.use(
      istRoute('ist_app', 'getAppConfig', () =>
        istFail(500, 'App config is not set up.'),
      ),
    );
    await render();
    await waitFor(() =>
      expect(screen.getByText('App content')).toBeOnTheScreen(),
    );
    expect(screen.queryByTestId('appStatus.maintenance')).toBeNull();
    expect(screen.queryByTestId('appStatus.force')).toBeNull();
  });

  it('keeps blocking from the saved config when offline', async () => {
    serve(45); // force
    await render();
    await screen.findByText('Time for an Update!');
    await screen.unmount();

    server.use(istRoute('ist_app', 'getAppConfig', () => istFail(500, 'down')));
    await render();
    expect(screen.getByText('Time for an Update!')).toBeOnTheScreen();
  });
});
