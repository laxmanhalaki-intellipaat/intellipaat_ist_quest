import React, { useMemo, useState } from 'react';
import { Platform, ScrollView, TextInput, View } from 'react-native';
import { makeStyles, monoFamily, typography, useTheme } from '@theme';
import { Text } from '@ui';
import { tokenizePython, type TokenKind } from '../../utils/pythonSyntax';

/**
 * Prototype phone editor = Monaco theme `istl` (dark): background #161A31,
 * current line #1D2240, line numbers #5E6688 (active #C6C6C6), Roboto (the
 * body font, size from the bodyLarge variant),
 * keywords and built-ins #B4A9FF, strings #FFC857, numbers #FF9E6B, comments
 * #7D84B3, text #D4D4D4, brackets coloured by depth (gold · orchid · blue).
 */
const EDITOR = {
  bg: '#161A31',
  line: '#1D2240',
  lineNo: '#5E6688',
  lineNoActive: '#C6C6C6',
  guide: '#404040',
  text: '#D4D4D4',
  keyword: '#B4A9FF',
  string: '#FFC857',
  number: '#FF9E6B',
  comment: '#7D84B3',
  brackets: ['#FFD700', '#DA70D6', '#179FFF'],
} as const;

const KIND_COLOR: Record<TokenKind, string> = {
  plain: EDITOR.text,
  keyword: EDITOR.keyword,
  function: EDITOR.text,
  number: EDITOR.number,
  string: EDITOR.string,
  comment: EDITOR.comment,
};

/** Monaco's Python grammar colours these built-ins like keywords. */
const BUILTINS = new Set(
  (
    'abs all any bin bool bytes callable chr dict dir divmod enumerate eval ' +
    'filter float format frozenset getattr hasattr hash hex id input int ' +
    'isinstance iter len list map max min next object oct open ord pow print ' +
    'range repr reversed round set slice sorted str sum super tuple type zip self'
  ).split(' '),
);

type Span = { text: string; color: string };

/** Tokens → coloured spans, with bracket-pair colours by nesting depth. */
function toSpans(code: string, highlight: boolean): Span[] {
  if (!highlight) return [{ text: code, color: EDITOR.text }];
  const out: Span[] = [];
  let depth = 0;
  for (const t of tokenizePython(code)) {
    if (t.kind === 'keyword' || t.kind === 'string' || t.kind === 'comment') {
      out.push({ text: t.text, color: KIND_COLOR[t.kind] });
      continue;
    }
    if (t.kind === 'number') {
      out.push({ text: t.text, color: EDITOR.number });
      continue;
    }
    // plain / name run: split out brackets and built-in names
    for (const part of t.text.split(/([()[\]{}]|[A-Za-z_]\w*)/)) {
      if (!part) continue;
      if (/^[([{]$/.test(part)) {
        out.push({ text: part, color: EDITOR.brackets[depth % 3] });
        depth++;
      } else if (/^[)\]}]$/.test(part)) {
        depth = Math.max(0, depth - 1);
        out.push({ text: part, color: EDITOR.brackets[depth % 3] });
      } else {
        const builtin = BUILTINS.has(part);
        out.push({ text: part, color: builtin ? EDITOR.keyword : EDITOR.text });
      }
    }
  }
  return out;
}

type Selection = { start: number; end: number };
type Props = {
  code: string;
  selection?: Selection;
  onChangeText: (text: string) => void;
  onSelectionChange: (sel: Selection) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  /** Python gets syntax colours; other languages render plain. */
  highlight?: boolean;
  accessibilityLabel?: string;
};

const LINE_HEIGHT = typography.bodyLarge.lineHeight;
const PAD_TOP = 12;

/**
 * Line-numbered Python editor. The TextInput renders highlighted <Text> spans as
 * its children (no overlay), so the caret and the colours always line up.
 */
export function CodeEditor({
  code,
  selection,
  onChangeText,
  onSelectionChange,
  onFocus,
  onBlur,
  highlight = true,
  accessibilityLabel = 'Code editor',
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [caret, setCaret] = useState(0);
  const spans = useMemo(() => toSpans(code, highlight), [code, highlight]);
  const lines = code.split('\n');
  const activeLine = code.slice(0, caret).split('\n').length - 1;
  const textStyle = typography.bodyLarge;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
      testID="codelab.editor"
    >
      <View
        pointerEvents="none"
        style={[styles.lineHi, { top: PAD_TOP + activeLine * LINE_HEIGHT }]}
      />
      <View
        style={styles.gutter}
        importantForAccessibility="no-hide-descendants"
      >
        {lines.map((_, i) => (
          <Text
            key={i}
            style={[
              styles.lineNo,
              { color: i === activeLine ? EDITOR.lineNoActive : EDITOR.lineNo },
            ]}
          >
            {i + 1}
          </Text>
        ))}
      </View>
      <View style={styles.code}>
        {lines.map((l, i) =>
          /^ {4}/.test(l) ? (
            <View
              key={i}
              pointerEvents="none"
              style={[styles.guide, { top: i * LINE_HEIGHT }]}
            />
          ) : null,
        )}
        <TextInput
          multiline
          scrollEnabled={false}
          onChangeText={onChangeText}
          selection={selection}
          onSelectionChange={e => {
            setCaret(e.nativeEvent.selection.start);
            onSelectionChange(e.nativeEvent.selection);
          }}
          onFocus={onFocus}
          onBlur={onBlur}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          spellCheck={false}
          smartInsertDelete={false}
          importantForAutofill="no"
          keyboardType={
            Platform.OS === 'ios' ? 'ascii-capable' : 'visible-password'
          }
          keyboardAppearance="dark"
          textAlignVertical="top"
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          accessibilityLabel={accessibilityLabel}
          style={[styles.input, textStyle, { color: EDITOR.text }]}
          testID="codelab.code"
        >
          {spans.map((s, i) => (
            <Text key={i} style={[textStyle, { color: s.color }]}>
              {s.text}
            </Text>
          ))}
        </TextInput>
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles(() => ({
  scroll: { flex: 1, backgroundColor: EDITOR.bg },
  content: {
    flexGrow: 1,
    flexDirection: 'row',
    paddingTop: PAD_TOP,
    paddingBottom: 14,
    paddingRight: 14,
  },
  lineHi: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: LINE_HEIGHT,
    backgroundColor: EDITOR.line,
  },
  // Monaco: numbers right-aligned in a 42 wide column, code starts at 68
  gutter: { width: 68, paddingRight: 26, alignItems: 'flex-end' },
  lineNo: { ...typography.bodyLarge, fontFamily: monoFamily },
  code: { flex: 1 },
  guide: {
    position: 'absolute',
    left: 0,
    width: 1,
    height: LINE_HEIGHT,
    backgroundColor: EDITOR.guide,
  },
  input: { flex: 1, padding: 0, paddingTop: 0, minHeight: '100%' },
}));
