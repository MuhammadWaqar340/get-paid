import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppMessage } from './app-message';
import { Screen } from './layout';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, left: 0, right: 0, bottom: 16 } };

describe('Screen', () => {
  it('renders its children, header and footer', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <Screen header={<Text>Header</Text>} footer={<Text>Footer</Text>}>
          <Text>Body content</Text>
        </Screen>
      </SafeAreaProvider>,
    );
    expect(screen.getByText('Body content')).toBeTruthy();
    expect(screen.getByText('Header')).toBeTruthy();
    expect(screen.getByText('Footer')).toBeTruthy();
  });
});

describe('AppMessage', () => {
  it('shows its title, detail and action', async () => {
    await render(<AppMessage title="Get Paid couldn't open your data" detail="disk I/O error" actionLabel="Try again" onAction={() => {}} />);
    expect(screen.getByText("Get Paid couldn't open your data")).toBeTruthy();
    expect(screen.getByText('disk I/O error')).toBeTruthy();
    expect(screen.getByText('Try again')).toBeTruthy();
  });
});
