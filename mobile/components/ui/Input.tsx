import { Eye, EyeOff } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { Colors, Fonts } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { GlassView } from './GlassView';
import { AppText } from './Text';

type InputProps = TextInputProps & {
  label?: string;
  error?: string | null;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  isPassword?: boolean;
  containerClassName?: string;
  radius?: number;
  height?: number;
};

export function Input({
  label,
  error,
  leftIcon,
  rightSlot,
  isPassword = false,
  containerClassName = '',
  className = '',
  radius = 18,
  height = 54,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const { isDark } = useAppTheme();
  const palette = isDark ? Colors.dark : Colors.light;
  const [hidden, setHidden] = useState(isPassword);
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? 'rgba(251,113,133,0.55)'
    : focused
      ? 'rgba(52,211,153,0.45)'
      : palette.border;

  return (
    <View className={`gap-1.5 ${containerClassName}`}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <View
        style={{
          borderRadius: radius + 4,
          padding: focused ? 3 : 0,
          backgroundColor: focused ? 'rgba(52,211,153,0.08)' : 'transparent',
        }}
      >
        <GlassView
          radius={radius}
          useBlur={false}
          borderColor={borderColor}
          contentStyle={{
            minHeight: height,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 14,
          }}
        >
          {leftIcon ? <View className="mr-2.5">{leftIcon}</View> : null}
          <TextInput
            placeholderTextColor={palette.textFaint}
            secureTextEntry={isPassword ? hidden : props.secureTextEntry}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            className={`flex-1 ${className}`}
            style={{
              fontFamily: Fonts.jakartaRegular,
              fontSize: 15,
              color: palette.text,
              paddingVertical: 10,
            }}
            {...props}
          />
          {rightSlot}
          {isPassword ? (
            <Pressable onPress={() => setHidden((prev) => !prev)} hitSlop={8}>
              {hidden ? (
                <Eye size={18} color={focused ? Colors.primaryBright : palette.textMuted} />
              ) : (
                <EyeOff size={18} color={focused ? Colors.primaryBright : palette.textMuted} />
              )}
            </Pressable>
          ) : null}
        </GlassView>
      </View>
      {error ? (
        <AppText variant="caption" style={{ color: Colors.status.expired }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
