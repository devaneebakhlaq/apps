import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Fonts } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { GlassView } from './GlassView';

export function GlassTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const router = useRouter();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const palette = isDark ? Colors.dark : Colors.light;
  const [barWidth, setBarWidth] = useState(0);
  const activeIdx = useSharedValue(state.index);

  useEffect(() => {
    activeIdx.value = withSpring(state.index, { damping: 18, stiffness: 220 });
  }, [activeIdx, state.index]);

  const tabCount = state.routes.length;
  const tabWidth = barWidth > 0 ? barWidth / tabCount : 0;

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: activeIdx.value * tabWidth + (tabWidth - 46) / 2 }],
    opacity: tabWidth > 0 ? 1 : 0,
  }));

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: Math.max(insets.bottom, 8) + 8,
        zIndex: 100,
        elevation: 20,
      }}
    >
      <GlassView
        radius={35}
        intensity={isDark ? 90 : 80}
        contentStyle={{
          height: 70,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 4,
          backgroundColor: isDark ? 'rgba(6, 12, 10, 0.92)' : 'rgba(255, 255, 255, 0.88)',
        }}
      >
        <View
          onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', height: '100%' }}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: 10,
                width: 46,
                height: 30,
                borderRadius: 15,
                backgroundColor: isDark ? 'rgba(52,211,153,0.18)' : 'rgba(16,185,129,0.16)',
                borderWidth: 1,
                borderColor: 'rgba(52,211,153,0.3)',
                shadowColor: Colors.primary,
                shadowOpacity: 0.4,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 2 },
              },
              pillStyle,
            ]}
          />

          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const label =
              typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : options.title ?? route.name;
            const isFocused = state.index === index;
            const color = isFocused
              ? isDark
                ? Colors.primaryBright
                : Colors.primaryPressed
              : palette.textMuted;

            const onPress = () => {
              void Haptics.selectionAsync().catch(() => undefined);
              let defaultPrevented = false;
              try {
                const event = navigation?.emit?.({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                defaultPrevented = Boolean(event?.defaultPrevented);
              } catch {
                defaultPrevented = false;
              }
              if (!isFocused && !defaultPrevented) {
                if (navigation?.navigate) {
                  navigation.navigate(route.name, route.params);
                } else {
                  router.navigate(`/(tabs)/${route.name}` as never);
                }
              }
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                hitSlop={6}
                onPress={onPress}
                style={{
                  flex: 1,
                  height: '100%',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                }}
              >
                <View style={{ transform: [{ scale: isFocused ? 1.12 : 1 }] }}>
                  {options.tabBarIcon?.({ focused: isFocused, color, size: 21 })}
                </View>
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: Fonts.jakartaSemiBold,
                    fontSize: 10.5,
                    color,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </GlassView>
    </View>
  );
}
