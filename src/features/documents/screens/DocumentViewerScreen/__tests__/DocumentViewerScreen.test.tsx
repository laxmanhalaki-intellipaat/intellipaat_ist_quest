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

  it('tries a failed file again', async () => {
    mockParams = { url: 'https://other.site/broken.pdf', kind: 'pdf' };
    await renderWithProviders(<DocumentViewerScreen />);
    await screen.findByTestId('viewer.failed');
    expect(screen.queryByTestId('viewer.zoomIn')).toBeNull();
    mockParams = { url: 'https://other.site/fixed.pdf', kind: 'pdf' };
    await fireEvent.press(screen.getByTestId('viewer.retry'));
    expect(await screen.findByTestId('pdf.mock')).toBeTruthy();
    expect(screen.queryByTestId('viewer.failed')).toBeNull();
  });

  const percent = () => screen.getByTestId('viewer.zoomReset');

  it('zooms a PDF with the buttons and stays on the page', async () => {
    mockParams = { url: 'https://other.site/guide.pdf', kind: 'pdf' };
    await renderWithProviders(<DocumentViewerScreen />);
    const pdf = await screen.findByTestId('pdf.mock');
    await fireEvent(pdf, 'pageChanged', 2, 3);
    expect(screen.getByTestId('viewer.page')).toHaveTextContent('Page 2 of 3');
    expect(screen.getByTestId('viewer.zoomOut')).toBeDisabled();

    await fireEvent.press(screen.getByTestId('viewer.zoomIn'));
    expect(percent()).toHaveTextContent('150%');
    expect(screen.getByTestId('pdf.mock').props).toMatchObject({
      scale: 1.5,
      page: 2,
    });

    // a pinch in the native view, then the next step from there
    await fireEvent(screen.getByTestId('pdf.mock'), 'scaleChanged', 2.3);
    expect(percent()).toHaveTextContent('230%');
    await fireEvent.press(screen.getByTestId('viewer.zoomIn'));
    expect(percent()).toHaveTextContent('300%');
  });

  it('resets a PDF pinched from 100 %: the native view gets a changed value', async () => {
    mockParams = { url: 'https://other.site/guide.pdf', kind: 'pdf' };
    await renderWithProviders(<DocumentViewerScreen />);
    const pdf = await screen.findByTestId('pdf.mock');
    await fireEvent(pdf, 'scaleChanged', 2.3);
    await fireEvent.press(percent());
    const { scale } = screen.getByTestId('pdf.mock').props;
    expect(scale).not.toBe(1);
    expect(scale).toBeCloseTo(1, 2);
    expect(percent()).toHaveTextContent('100%');
  });

  it('shows an image and zooms it with the buttons', async () => {
    mockParams = { url: 'https://other.site/photo.jpg', kind: 'image' };
    await renderWithProviders(<DocumentViewerScreen />);
    const image = await screen.findByTestId('viewer.image');
    // no controls until there is something to zoom
    expect(screen.queryByTestId('viewer.zoomIn')).toBeNull();
    await fireEvent(image, 'load', {
      nativeEvent: { source: { width: 800, height: 200 } },
    });
    expect(screen.queryByTestId('viewer.page')).toBeNull();

    for (const step of ['150%', '200%', '300%', '400%', '500%']) {
      await fireEvent.press(screen.getByTestId('viewer.zoomIn'));
      expect(percent()).toHaveTextContent(step);
    }
    expect(screen.getByTestId('viewer.zoomIn')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('viewer.zoomOut'));
    expect(percent()).toHaveTextContent('400%');
    await fireEvent.press(percent());
    expect(percent()).toHaveTextContent('100%');
  });

  it('an image that cannot be drawn shows the message', async () => {
    mockParams = { url: 'data:image/png;base64,AA', kind: 'image' };
    await renderWithProviders(<DocumentViewerScreen />);
    await fireEvent(await screen.findByTestId('viewer.image'), 'error');
    expect(screen.getByText('The file may be damaged.')).toBeTruthy();
    expect(screen.queryByTestId('viewer.retry')).toBeNull();
  });
});
