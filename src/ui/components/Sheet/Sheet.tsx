import React, {
  forwardRef,
  useCallback,
  useMemo,
  type ReactNode,
  type Ref,
} from 'react';
import {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetView,
  type BottomSheetBackdropProps,
  type BottomSheetFooterProps,
  type BottomSheetScrollViewMethods,
} from '@gorhom/bottom-sheet';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles } from '@theme';

export type SheetRef = BottomSheetModal;
export type SheetScrollRef = BottomSheetScrollViewMethods;

/** grabber area: 12 top padding + 4 grabber + 8 bottom */
const HANDLE_HEIGHT = 24;
/** space between the floating action (×) and the sheet's top edge */
const FLOATING_GAP = 3;
/** horizontal content padding of every sheet (designs: 20 pt) */
export const SHEET_PADDING_X = 20;
/** top padding of sheet content (below the handle) */
const CONTENT_PADDING_TOP = 8;
/** extra space after the last row, on top of the bottom safe area */
const CONTENT_PADDING_BOTTOM = 16;

/**
 * Converts a height measured INSIDE a sheet's content (from its top edge) into the
 * full sheet height needed to show exactly that much: handle + padding + content
 * + bottom safe area. Use it to build content-based snap steps instead of '%'.
 */
export function useSheetHeightFor(handle = true) {
  const insets = useSafeAreaInsets();
  return useCallback(
    (contentHeight: number) =>
      Math.ceil(
        (handle ? HANDLE_HEIGHT : 0) +
          CONTENT_PADDING_TOP +
          contentHeight +
          insets.bottom +
          CONTENT_PADDING_BOTTOM,
      ),
    [handle, insets.bottom],
  );
}

type Props = {
  children: ReactNode;
  /** Rendered just above the sheet's top-right corner (e.g. the close "×" FAB). */
  floatingAction?: ReactNode;
  /** Show the grab handle (default). Sheets with their own close button in the header hide it. */
  handle?: boolean;
  /** Scrollable content for tall sheets (still sized to content up to the screen height). */
  scrollable?: boolean;
  scrollRef?: Ref<SheetScrollRef>;
  /**
   * Extra resting steps below the content height, e.g. ['40%']. The content
   * height is always the top step (dynamic sizing). Dragging down moves one
   * step at a time; dragging down from the lowest step closes the sheet.
   */
  snapPoints?: (number | `${number}%`)[];
  /** Step to open at (index into the steps, lowest = 0). Default: the lowest. */
  initialIndex?: number;
  /** Reports the sheet's natural height (content + handle) once laid out. */
  onHeight?: (height: number) => void;
  onDismiss?: () => void;
  testID?: string;
};

/**
 * Themed modal bottom sheet: dimmed backdrop (tap to close), rounded top,
 * optional grab handle, content-sized height, safe-area bottom padding.
 * Open with ref.current?.present(), close with ref.current?.dismiss().
 */
export const Sheet = forwardRef<SheetRef, Props>(function SheetImpl(
  {
    children,
    floatingAction,
    handle = true,
    scrollable,
    scrollRef,
    snapPoints,
    initialIndex = 0,
    onHeight,
    onDismiss,
    testID,
  },
  ref,
) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        style={[props.style, styles.backdrop]}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.5}
        pressBehavior="close"
      />
    ),
    [styles],
  );

  // Safe area: an opaque strip pinned to the bottom of the VISIBLE sheet at every
  // snap height, so content never shows through the Android navigation bar /
  // iOS home indicator — even when the sheet rests part-way or is being dragged.
  const renderSafeAreaFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props}>
        <View
          pointerEvents="none"
          style={[styles.safeArea, { height: insets.bottom }]}
        />
      </BottomSheetFooter>
    ),
    [styles, insets.bottom],
  );

  const renderHandle = useCallback(
    () => (
      <View style={styles.handleArea}>
        {floatingAction ? (
          <View style={styles.floating}>{floatingAction}</View>
        ) : null}
        <View style={styles.grabber} />
      </View>
    ),
    [styles, floatingAction],
  );

  // Must be ONE flat object: @gorhom/bottom-sheet merges array styles with
  // StyleSheet.compose(...arr), which keeps only the first two entries — an
  // array here silently dropped the safe-area paddingBottom, so the last row
  // ended up under the Android navigation bar / iOS home indicator.
  const contentStyle = useMemo(
    () =>
      StyleSheet.flatten([
        styles.content,
        !handle && styles.contentNoHandle,
        { paddingBottom: insets.bottom + CONTENT_PADDING_BOTTOM },
      ]),
    [styles, handle, insets.bottom],
  );

  const handleHeight = handle ? HANDLE_HEIGHT : 0;
  const reportLayout = useCallback(
    (e: LayoutChangeEvent) =>
      onHeight?.(Math.round(e.nativeEvent.layout.height + handleHeight)),
    [onHeight, handleHeight],
  );
  const reportContentSize = useCallback(
    (_w: number, h: number) => onHeight?.(Math.round(h + handleHeight)),
    [onHeight, handleHeight],
  );

  return (
    <BottomSheetModal
      ref={ref}
      enableDynamicSizing
      snapPoints={snapPoints}
      index={initialIndex}
      // never grow under the status bar / notch
      topInset={insets.top}
      backdropComponent={renderBackdrop}
      handleComponent={handle ? renderHandle : null}
      backgroundStyle={styles.background}
      footerComponent={insets.bottom > 0 ? renderSafeAreaFooter : undefined}
      onDismiss={onDismiss}
    >
      {scrollable ? (
        <BottomSheetScrollView
          ref={scrollRef}
          contentContainerStyle={contentStyle}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={onHeight ? reportContentSize : undefined}
          testID={testID}
        >
          {children}
        </BottomSheetScrollView>
      ) : (
        <BottomSheetView
          style={contentStyle}
          onLayout={onHeight ? reportLayout : undefined}
          testID={testID}
        >
          {children}
        </BottomSheetView>
      )}
    </BottomSheetModal>
  );
});

const useStyles = makeStyles(t => ({
  backdrop: { backgroundColor: t.colors.backdrop },
  safeArea: { backgroundColor: t.colors.surface },
  background: {
    backgroundColor: t.colors.surface,
    borderTopLeftRadius: t.radii.xl - 4,
    borderTopRightRadius: t.radii.xl - 4,
  },
  // Fixed height so the floating action can be placed with exact numbers
  // (a percentage `bottom` doesn't resolve against this view inside the sheet).
  handleArea: {
    height: HANDLE_HEIGHT,
    alignItems: 'center',
    paddingTop: t.space.md,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: t.colors.borderStrong,
  },
  // Sits fully above the sheet's top edge, FLOATING_GAP pt clear of it (as in the design)
  floating: {
    position: 'absolute',
    right: t.layout.fabOffset,
    bottom: HANDLE_HEIGHT + FLOATING_GAP,
  },
  content: {
    paddingHorizontal: SHEET_PADDING_X,
    paddingTop: CONTENT_PADDING_TOP,
  },
  contentNoHandle: { paddingTop: t.space.xl },
}));
