type ClipboardModule = { setString: (s: string) => void };

/**
 * Clipboard wrapper. Required lazily so a build without the native module
 * (before `yarn pods` + rebuild) just reports failure instead of crashing.
 */
export function copyText(text: string): boolean {
  try {
    const mod = require('@react-native-clipboard/clipboard') as
      | { default?: ClipboardModule }
      | ClipboardModule;
    const clipboard =
      ('default' in mod && mod.default) || (mod as ClipboardModule);
    clipboard.setString(text);
    return true;
  } catch {
    return false;
  }
}
