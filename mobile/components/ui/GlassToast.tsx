import { AlertCircle, CalendarClock, CheckCircle2 } from 'lucide-react-native';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInUp, FadeOutUp, runOnJS } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/theme';
import { useToast } from '../../context/ToastContext';
import { GlassView } from './GlassView';
import { IconBadge } from './IconBadge';
import { AppText } from './Text';

export function GlassToast() {
  const { toast, hideToast } = useToast();
  const insets = useSafeAreaInsets();

  if (!toast) return null;

  const tone = toast.tone ?? 'emerald';
  const icon =
    tone === 'coral' ? (
      <AlertCircle size={20} color={Colors.status.expired} />
    ) : tone === 'amber' ? (
      <CalendarClock size={20} color={Colors.status.expiring} />
    ) : (
      <CheckCircle2 size={20} color={Colors.primaryBright} />
    );

  const swipeUp = Gesture.Pan().onEnd((e) => {
    if (e.translationY < -20) {
      runOnJS(hideToast)();
    }
  });

  return (
    <Animated.View
      entering={FadeInUp.springify().damping(18)}
      exiting={FadeOutUp.duration(180)}
      style={{
        position: 'absolute',
        top: insets.top + 8,
        left: 16,
        right: 16,
        zIndex: 999,
      }}
    >
      <GestureDetector gesture={swipeUp}>
        <Pressable
          onPress={() => {
            const cb = toast.onPress;
            hideToast();
            cb?.();
          }}
        >
          <GlassView radius={22} padding={12} intensity={55}>
            <View className="flex-row items-center gap-3">
              <IconBadge icon={icon} tone={tone} size={40} />
              <View className="flex-1">
                <AppText variant="label" numberOfLines={1}>
                  {toast.title}
                </AppText>
                <AppText variant="caption" muted numberOfLines={2}>
                  {toast.message}
                </AppText>
              </View>
            </View>
          </GlassView>
        </Pressable>
      </GestureDetector>
    </Animated.View>
  );
}
