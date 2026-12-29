import { useCallback, useRef, useState } from 'react';
import {
  Animated,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useReducedMotion } from './useReducedMotion';

// Header atas bersembunyi saat daftar digeser ke bawah dan muncul lagi
// saat digeser ke atas atau kembali ke posisi paling atas. Header tetap
// di aliran tata letak: margin bawah negatif menarik konten naik
// menggantikan ruangnya, jadi bilah pencarian di bawahnya ikut naik.
export function useHideOnScrollHeader() {
  const reducedMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const lastY = useRef(0);
  const hidden = useRef(false);
  const [headerHeight, setHeaderHeight] = useState(0);

  const setHidden = useCallback(
    (next: boolean) => {
      if (hidden.current === next) return;
      hidden.current = next;
      Animated.timing(progress, {
        toValue: next ? 1 : 0,
        duration: reducedMotion ? 0 : 220,
        useNativeDriver: false,
      }).start();
    },
    [progress, reducedMotion],
  );

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      const delta = y - lastY.current;
      if (y <= 10) {
        setHidden(false);
      } else if (delta > 6 && y > 80) {
        setHidden(true);
      } else if (delta < -6) {
        setHidden(false);
      }
      lastY.current = y;
    },
    [setHidden],
  );

  const onHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    setHeaderHeight((prev) => (Math.abs(prev - height) > 1 ? height : prev));
  }, []);

  const headerStyle = {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    marginBottom: progress.interpolate({
      inputRange: [0, 1],
      outputRange: [0, -headerHeight],
    }),
    transform: [
      {
        translateY: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -headerHeight],
        }),
      },
    ],
  };

  return { onScroll, onHeaderLayout, headerStyle };
}
