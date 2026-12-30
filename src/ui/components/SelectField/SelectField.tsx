import React, { useRef, useState, type ComponentRef } from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import {
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

export type SelectOption<K extends string = string> = { key: K; label: string };

/** gap between the box and the menu, and the least space to a screen edge */
const GAP = 6;
const OPTION_HEIGHT = 48;

/** where the menu goes, in the overlay's own coordinates */
type Place = {
  left: number;
  width: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
};

type Props<K extends string> = {
  label: string;
  options: SelectOption<K>[];
  value: K;
  onChange: (key: K) => void;
  testID?: string;
};

/**
 * Dropdown that looks like TextField: label · bordered box with the chosen
 * option and a chevron. The options float over the content under the box (above
 * it when there is no room below), so nothing on the page moves; the chosen one
 * has a tick. A tap outside or Back closes them.
 */
export function SelectField<K extends string>({
  label,
  options,
  value,
  onChange,
  testID = 'select',
}: Props<K>) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const boxRef = useRef<ComponentRef<typeof View>>(null);
  const overlayRef = useRef<ComponentRef<typeof View>>(null);

  const show = () => {
    setPlace(null);
    if (!Keyboard.isVisible()) return setOpen(true);
    // the page settles once the keyboard is gone: open (and measure) after that
    const sub = Keyboard.addListener('keyboardDidHide', () => {
      sub.remove();
      setOpen(true);
    });
    Keyboard.dismiss();
  };

  // Both are measured, so it doesn't matter where the overlay's window starts.
  const measure = () =>
    overlayRef.current?.measureInWindow((ox, oy, _ow, oh) =>
      boxRef.current?.measureInWindow((x, y, width, height) => {
        const top = y - oy;
        const below = oh - insets.bottom - (top + height) - GAP * 2;
        const above = top - insets.top - GAP * 2;
        const wanted = options.length * OPTION_HEIGHT;
        const up = below < wanted && above > below;
        setPlace({
          left: x - ox,
          width,
          maxHeight: up ? above : below,
          ...(up ? { bottom: oh - top + GAP } : { top: top + height + GAP }),
        });
      }),
    );

  const current = options.find(o => o.key === value)?.label ?? '';
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View style={styles.field}>
      <Text variant="label" color="textBody">
        {label}
      </Text>
      <View ref={boxRef} collapsable={false}>
        <Touchable
          onPress={show}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${current}`}
          accessibilityState={{ expanded: open }}
          style={[styles.box, open && styles.boxOpen]}
          testID={testID}
        >
          <Text variant="bodyLarge" style={styles.flex} numberOfLines={1}>
            {current}
          </Text>
          <Chevron size={18} color={colors.textPrimary} strokeWidth={2} />
        </Touchable>
      </View>
      {open ? (
        <Modal
          visible
          transparent
          animationType="none"
          onRequestClose={() => setOpen(false)}
          statusBarTranslucent
          navigationBarTranslucent
        >
          <View
            ref={overlayRef}
            collapsable={false}
            style={styles.flex}
            onLayout={measure}
          >
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setOpen(false)}
              accessibilityLabel="Close"
              testID={`${testID}.backdrop`}
            />
            {/* unseen until it knows its place */}
            <View
              style={[styles.menu, place ?? styles.unplaced]}
              testID={`${testID}.menu`}
            >
              <ScrollView bounces={false} style={styles.scroll}>
                {options.map((o, i) => {
                  const selected = o.key === value;
                  return (
                    <Touchable
                      key={o.key}
                      onPress={() => {
                        onChange(o.key);
                        setOpen(false);
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={o.label}
                      style={[styles.option, i > 0 && styles.divider]}
                      testID={`${testID}.${o.key || 'any'}`}
                    >
                      <Text
                        variant={selected ? 'bodyStrong' : 'bodyLarge'}
                        style={styles.flex}
                      >
                        {o.label}
                      </Text>
                      {selected ? (
                        <Check
                          size={18}
                          color={colors.primary}
                          strokeWidth={2.2}
                        />
                      ) : null}
                    </Touchable>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  field: { gap: t.space.sm },
  box: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    paddingHorizontal: t.space.lg,
    borderRadius: t.radii.md,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
  },
  boxOpen: { borderColor: t.colors.primary },
  menu: {
    position: 'absolute',
    borderRadius: t.radii.md,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    ...t.shadows.raised,
  },
  unplaced: { opacity: 0 },
  // clips the rows to the corners here: on the menu it would cut the shadow
  scroll: { flexGrow: 0, borderRadius: t.radii.md },
  option: {
    minHeight: OPTION_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    paddingHorizontal: t.space.lg,
    paddingVertical: t.space.sm,
  },
  divider: {
    borderTopWidth: t.layout.hairline,
    borderTopColor: t.colors.border,
  },
  flex: { flex: 1 },
}));
