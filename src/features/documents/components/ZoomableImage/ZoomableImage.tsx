import React, { useImperativeHandle, useState, type Ref } from 'react';
import { Image, Platform, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { makeStyles } from '@theme';
import {
  clamp,
  DOUBLE_TAP_ZOOM,
  fitInside,
  MAX_ZOOM,
  MIN_ZOOM,
  zoomOffset,
  type ZoomHandle,
} from '../../utils/zoom';

/**
 * iOS decodes an image at its layout size, so it would blur when zoomed. Lay
 * it out larger there and scale it back down. Android keeps full resolution.
 */
const DETAIL = Platform.OS === 'ios' ? 3 : 1;

type Props = {
  ref?: Ref<ZoomHandle>;
  url: string;
  headers?: Record<string, string>;
  accessibilityLabel: string;
  onZoomChange: (zoom: number) => void;
  onLoad?: () => void;
  onError: () => void;
  testID?: string;
};

/** An image fitted to the space: pinch or double tap to zoom, drag to move. */
export function ZoomableImage({
  ref,
  url,
  headers,
  accessibilityLabel,
  onZoomChange,
  onLoad,
  onError,
  testID,
}: Props) {
  const styles = useStyles();
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [ratio, setRatio] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const fitted = ratio && box.height ? fitInside(ratio, box) : box;

  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  // where the current pinch began
  const start = useSharedValue({ scale: 1, x: 0, y: 0, fx: 0, fy: 0 });

  const report = (zoom: number) => {
    setZoomed(zoom > MIN_ZOOM);
    onZoomChange(zoom);
  };

  const animateTo = (to: number, fx: number, fy: number) => {
    'worklet';
    const from = scale.value;
    const nextX = zoomOffset({
      from,
      to,
      offset: x.value,
      startFocal: fx,
      focal: fx,
      content: fitted.width,
      box: box.width,
    });
    const nextY = zoomOffset({
      from,
      to,
      offset: y.value,
      startFocal: fy,
      focal: fy,
      content: fitted.height,
      box: box.height,
    });
    scale.value = withTiming(to);
    x.value = withTiming(nextX);
    y.value = withTiming(nextY);
  };

  useImperativeHandle(ref, () => ({
    zoomTo: zoom => {
      const to = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
      animateTo(to, 0, 0);
      report(to);
    },
  }));

  const pinch = usePinchGesture({
    onActivate: e => {
      'worklet';
      start.value = {
        scale: scale.value,
        x: x.value,
        y: y.value,
        fx: e.focalX - box.width / 2,
        fy: e.focalY - box.height / 2,
      };
    },
    onUpdate: e => {
      'worklet';
      const s = start.value;
      const to = clamp(s.scale * e.scale, MIN_ZOOM, MAX_ZOOM);
      x.value = zoomOffset({
        from: s.scale,
        to,
        offset: s.x,
        startFocal: s.fx,
        focal: e.focalX - box.width / 2,
        content: fitted.width,
        box: box.width,
      });
      y.value = zoomOffset({
        from: s.scale,
        to,
        offset: s.y,
        startFocal: s.fy,
        focal: e.focalY - box.height / 2,
        content: fitted.height,
        box: box.height,
      });
      scale.value = to;
    },
    onDeactivate: () => {
      'worklet';
      scheduleOnRN(report, scale.value);
    },
  });

  const pan = usePanGesture({
    // off at 100 %, so the swipe back to the previous screen still works
    enabled: zoomed,
    maxPointers: 1,
    onUpdate: e => {
      'worklet';
      const limitX = Math.max(0, (fitted.width * scale.value - box.width) / 2);
      const limitY = Math.max(
        0,
        (fitted.height * scale.value - box.height) / 2,
      );
      x.value = clamp(x.value + e.changeX, -limitX, limitX);
      y.value = clamp(y.value + e.changeY, -limitY, limitY);
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: e => {
      'worklet';
      const to = scale.value > MIN_ZOOM ? MIN_ZOOM : DOUBLE_TAP_ZOOM;
      animateTo(to, e.x - box.width / 2, e.y - box.height / 2);
      scheduleOnRN(report, to);
    },
  });

  const gesture = useSimultaneousGestures(pinch, pan, doubleTap);

  const moved = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: scale.value },
    ],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width === box.width && height === box.height) return;
    setBox({ width, height });
    // a new size (rotation, split screen): start again from the whole image
    scale.value = 1;
    x.value = 0;
    y.value = 0;
    report(1);
  };

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.box} onLayout={onLayout} collapsable={false}>
        <Animated.View style={[styles.content, fitted, moved]}>
          <Image
            source={{ uri: url, headers }}
            resizeMode="contain"
            onLoad={({ nativeEvent: { source: s } }) => {
              if (s?.width && s?.height)
                setRatio(known => known ?? s.width / s.height);
              onLoad?.();
            }}
            onError={onError}
            style={[
              {
                width: fitted.width * DETAIL,
                height: fitted.height * DETAIL,
                transform: [{ scale: 1 / DETAIL }],
              },
              ratio ? styles.loaded : null,
            ]}
            accessibilityLabel={accessibilityLabel}
            testID={testID}
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const useStyles = makeStyles(t => ({
  box: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  content: { alignItems: 'center', justifyContent: 'center' },
  // white shows behind transparent PNGs
  loaded: { backgroundColor: t.colors.onPrimary },
}));
