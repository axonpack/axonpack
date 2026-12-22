import { useEffect, useRef, type ReactNode } from 'react';
import { Animated } from 'react-native';

/** Fades its content in once on mount, unless `skip` was set then. */
export function FadeIn({ ms, skip, children }: { ms: number; skip: boolean; children: ReactNode }) {
  // Read once: a block on screen from the first render, or one that already faded, stays put.
  const opacity = useRef(new Animated.Value(skip ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: ms, useNativeDriver: true }).start();
  }, [opacity, ms]);
  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}
