/**
 * @format
 */
import 'react-native-gesture-handler';
import { AppRegistry, LogBox } from 'react-native';
import App from './src/app/App';
import { name as appName } from './app.json';

// Third-party noise only: @gorhom/bottom-sheet passes hook dependency arrays that
// Reanimated 4 ignores on native and warns about. Not actionable in our code.
LogBox.ignoreLogs(['[Reanimated] Dependencies should only be used on the web']);

AppRegistry.registerComponent(appName, () => App);
