import { Eye, EyeOff } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { useAppTheme } from '../../context/ThemeContext';
import { AppText } from './Text';

type InputProps = TextInputProps & {
  label?: string;
  error?: string | null;
  leftIcon?: React.ReactNode;
  isPassword?: boolean;
  containerClassName?: string;
};

export function Input({
  label,
  error,
  leftIcon,
  isPassword = false,
  containerClassName = '',
  className = '',
  ...props
}: InputProps) {
  const { palette } = useAppTheme();
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View className={`gap-1.5 ${containerClassName}`}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <View
        className={`flex-row items-center rounded-2xl border px-3.5 py-3 bg-white dark:bg-[#1A2520] ${
          error ? 'border-[#DC2626]' : 'border-[#E2E8F0] dark:border-[#2B3A33]'
        }`}
      >
        {leftIcon ? <View className="mr-2.5">{leftIcon}</View> : null}
        <TextInput
          placeholderTextColor={palette.textMuted}
          secureTextEntry={isPassword ? hidden : props.secureTextEntry}
          className={`flex-1 text-base text-[#17221D] dark:text-[#F1F5F3] ${className}`}
          {...props}
        />
        {isPassword ? (
          <Pressable onPress={() => setHidden((prev) => !prev)} hitSlop={8}>
            {hidden ? (
              <Eye size={18} color={palette.textMuted} />
            ) : (
              <EyeOff size={18} color={palette.textMuted} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" className="text-[#DC2626] dark:text-[#F87171]">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
