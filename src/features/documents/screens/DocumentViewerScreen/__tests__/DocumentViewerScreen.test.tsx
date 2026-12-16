import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { secureStorage } from '@services/storage/secureStorage';
import { renderWithProviders } from '@test/renderWithProviders';
import { DocumentViewerScreen } from '../DocumentViewerScreen';

let mockParams: { url: string; kind: 'pdf' | 'image'; title?: string };
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ goBack: mockGoBack, navigate: jest.fn() }),
  useRoute: () => ({ params: mockParams }),
}));

beforeEach(() => {
  mockGoBack.mockClear();
  jest
    .spyOn(secureStorage, 'getTokens')
    .mockResolvedValue({ accessToken: 'tok', refreshToken: 'r' });
});
afterEach(() => jest.restoreAllMocks());

describe('DocumentViewerScreen', () => {
  it('shows a PDF with its page count; the token only goes to the IST API', async () => {
    mockParams = {
      url: 'https://api.test.local/wp-json/ist/v1/passport/evidence/3.pdf',
      kind: 'pdf',
      title: 'Hackathon certificate',
    };
    await renderWithProviders(<DocumentViewerScreen />);
    expect(await screen.findByTestId('viewer.page')).toHaveTextContent(
      'Page 1 of 3',
    );
    expect(screen.getByText('Hackathon certificate')).toBeTruthy();
    expect(screen.getByTestId('pdf.mock').props.source.headers).toEqual({
      Authorization: 'Bearer tok',
    });
  });

  it('sends no token to other sites', async () => {
    mockParams = { url: 'https://other.site/guide.pdf', kind: 'pdf' };
    await renderWithProviders(<DocumentViewerScreen />);
    expect(await screen.findByTestId('pdf.mock')).toBeTruthy();
    expect(screen.getByTestId('pdf.mock').props.source.headers).toEqual({});
    expect(screen.getByText('guide.pdf')).toBeTruthy();
  });

  it('when the file cannot be shown, offers the browser', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    mockParams = { url: 'https://other.site/broken.pdf', kind: 'pdf' };
    await renderWithProviders(<DocumentViewerScreen />);
    expect(await screen.findByTestId('viewer.failed')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('viewer.openBrowser'));
    expect(open).toHaveBeenCalledWith('https://other.site/broken.pdf');
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('shows an image', async () => {
    mockParams = { url: 'https://other.site/photo.jpg', kind: 'image' };
    await renderWithProviders(<DocumentViewerScreen />);
    expect(await screen.findByTestId('viewer.image')).toBeTruthy();
  });
});
