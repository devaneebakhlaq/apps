import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { Colors, Fonts, Gradients } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { GlassView } from './GlassView';

type ChipProps = {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
};

export function Chip({ label, active = false, onPress, icon }: ChipProps) {
  const { isDark } = useAppTheme();
  const palette = isDark ? Colors.dark : Colors.light;
  const scale = useSharedValue(1);

  useEffect(() => {
    if (active) {
      scale.value = withSequence(
        withSpring(1.04, { damping: 14, stiffness: 320 }),
        withSpring(1, { damping: 16, stiffness: 260 }),
      );
    }
  }, [active, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const inner = (
    <View className="flex-row items-center gap-1.5">
      {icon}
      <Text
        numberOfLines={1}
        style={{
          fontFamily: Fonts.jakartaSemiBold,
          fontSize: 13,
          color: active ? '#04130D' : palette.text,
        }}
      >
        {label}
      </Text>
    </View>
  );

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={() => {
          void Haptics.selectionAsync().catch(() => undefined);
          onPress?.();
        }}
      >
        {active ? (
          <View
            style={{
              borderRadius: 999,
              paddingHorizontal: 14,
              paddingVertical: 8,
              overflow: 'hidden',
            }}
          >
            <LinearGradient
              colors={Gradients.primary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            {inner}
          </View>
        ) : (
          <GlassView
            radius={999}
            useBlur={false}
            contentStyle={{
              paddingHorizontal: 14,
              paddingVertical: 8,
            }}
          >
            {inner}
          </GlassView>
        )}
      </Pressable>
    </Animated.View>
  );
}
