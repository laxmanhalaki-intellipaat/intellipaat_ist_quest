import React, { type ReactNode } from 'react';
import {
  RefreshControl,
  ScrollView,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
  type Edge,
} from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '@theme';
import { useDevScroll } from './useDevScroll';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Merged into the scroll content container (padding overrides etc.) */
  contentStyle?: StyleProp<ViewStyle>;
  /**
   * Fixed (non-scrolling) header on a surface background with a divider below,
   * e.g. title + PillTabs. The status-bar area takes the same colour.
   */
  header?: ReactNode;
  /**
   * Fixed row above the scroll on the page background (no divider), e.g. the
   * "‹ Back" button of a stack screen, so it never scrolls out of reach.
   */
  topBar?: ReactNode;
  /** Floating element pinned bottom-right above the tab bar (e.g. help FAB) */
  overlay?: ReactNode;
  /**
   * Fixed bottom bar (surface, top divider, bottom safe area), e.g. Previous / Next.
   * Use with edges={['top']} on stack screens without a tab bar.
   */
  footer?: ReactNode;
  testID?: string;
};

/** SafeArea + background + optional fixed header + scroll + pull-to-refresh + floating overlay. */
export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  refreshing,
  onRefresh,
  contentStyle,
  header,
  topBar,
  overlay,
  footer,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const devScroll = useDevScroll();
  return (
    <SafeAreaView
      style={[styles.safe, header ? styles.safeWithHeader : null]}
      edges={edges}
      testID={testID}
    >
      {header ? <View style={styles.header}>{header}</View> : null}
      {topBar ? (
        <View
          style={styles.topBar}
          testID={testID ? `${testID}.topBar` : undefined}
        >
          {topBar}
        </View>
      ) : null}
      <View style={styles.body}>
        {scroll ? (
          <ScrollView
            {...devScroll}
            contentContainerStyle={[
              styles.content,
              overlay ? styles.withOverlay : null,
              contentStyle,
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            // iOS: scroll a focused field above the keyboard (Android uses adjustResize)
            automaticallyAdjustKeyboardInsets
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={!!refreshing}
                  onRefresh={onRefresh}
                  tintColor={colors.primary}
                  colors={[colors.primary]}
                  progressBackgroundColor={colors.surface}
                />
              ) : undefined
            }
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.content, styles.fill, contentStyle]}>
            {children}
          </View>
        )}
      </View>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          {footer}
        </View>
      ) : null}
      {overlay ? (
        <View style={styles.overlay} pointerEvents="box-none">
          {overlay}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const useStyles = makeStyles(t => ({
  safe: { flex: 1, backgroundColor: t.colors.background },
  safeWithHeader: { backgroundColor: t.colors.surface },
  header: {
    backgroundColor: t.colors.surface,
    borderBottomWidth: t.layout.hairline,
    borderBottomColor: t.colors.border,
  },
  body: { flex: 1, backgroundColor: t.colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: t.layout.screenPaddingX,
    paddingTop: t.space.md,
    paddingBottom: t.space.sm,
    backgroundColor: t.colors.background,
  },
  content: {
    paddingHorizontal: t.layout.screenPaddingX,
    paddingVertical: t.space.lg,
    gap: t.layout.cardGap,
  },
  // keep the last card clear of the floating button
  withOverlay: {
    paddingBottom: t.layout.fabSize + t.layout.fabOffset * 2 + t.space.md,
  },
  fill: { flex: 1 },
  footer: {
    paddingTop: t.space.md,
    paddingHorizontal: t.layout.screenPaddingX,
    backgroundColor: t.colors.surface,
    borderTopWidth: t.layout.hairline,
    borderTopColor: t.colors.border,
  },
  overlay: {
    position: 'absolute',
    right: t.layout.fabOffset,
    bottom: t.layout.fabOffset,
  },
}));
