import { Link, router } from 'expo-router';
import { Lock, Mail, User as UserIcon } from 'lucide-react-native';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/ui/Button';
import { GlassView } from '../../components/ui/GlassView';
import { Input } from '../../components/ui/Input';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { ApiError } from '../../services/api';

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter at least 2 characters'),
    email: z.string().trim().email('Enter a valid email address'),
    password: z.string().min(8, 'Use at least 8 characters').max(100),
    confirmPassword: z.string().min(8, 'Confirm your password'),
  })
  .refine((val) => val.password === val.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const { isDark } = useAppTheme();
  const palette = isDark ? Colors.dark : Colors.light;
  const accent = isDark ? Colors.primaryBright : Colors.primaryPressed;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [loading, setLoading] = useState(false);

  const shakeX = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));
  const triggerShake = () => {
    shakeX.value = withSequence(
      withTiming(-8, { duration: 55 }),
      withTiming(8, { duration: 55 }),
      withTiming(-6, { duration: 55 }),
      withTiming(0, { duration: 55 }),
    );
  };

  const onSubmit = async () => {
    const parsed = registerSchema.safeParse({ fullName, email, password, confirmPassword });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors({
        fullName: flat.fullName?.[0],
        email: flat.email?.[0],
        password: flat.password?.[0],
        confirmPassword: flat.confirmPassword?.[0],
      });
      triggerShake();
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await signUp(parsed.data);
      router.replace('/(tabs)/home');
    } catch (err) {
      setErrors({
        form: err instanceof ApiError ? err.message : 'Unable to create account right now',
      });
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-transparent">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView contentContainerClassName="flex-grow justify-center px-5 py-8">
          <View className="mb-6 items-center gap-2.5">
            <BrandLogo size={56} />
            <AppText variant="title" className="text-center mt-1">
              Create account
            </AppText>
            <AppText variant="body" muted className="text-center">
              Keep every important document organized and searchable
            </AppText>
          </View>

          <GlassView radius={28} padding={20}>
            <View className="gap-4">
              <Input
                label="Full name"
                placeholder="Alex Morgan"
                value={fullName}
                onChangeText={setFullName}
                leftIcon={<UserIcon size={18} color={palette.textMuted} />}
                error={errors.fullName}
              />
              <Input
                label="Email"
                placeholder="you@example.com"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                leftIcon={<Mail size={18} color={palette.textMuted} />}
                error={errors.email}
              />
              <Input
                label="Password"
                placeholder="At least 8 characters"
                value={password}
                onChangeText={setPassword}
                isPassword
                leftIcon={<Lock size={18} color={palette.textMuted} />}
                error={errors.password}
              />
              <Input
                label="Confirm password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                isPassword
                leftIcon={<Lock size={18} color={palette.textMuted} />}
                error={errors.confirmPassword}
              />

              {errors.form ? (
                <Animated.View
                  style={shakeStyle}
                  className="rounded-2xl border border-[#FB7185]/40 bg-[#FB7185]/15 p-3"
                >
                  <AppText variant="caption" style={{ color: Colors.status.expired }}>
                    {errors.form}
                  </AppText>
                </Animated.View>
              ) : null}

              <Button label="Create Account" onPress={onSubmit} loading={loading} />
            </View>
          </GlassView>

          <View className="mt-7 flex-row items-center justify-center gap-1.5">
            <AppText variant="body" muted>
              Already have an account?
            </AppText>
            <Link href="/(auth)/login">
              <AppText variant="subtitle" style={{ color: accent }}>
                Sign in
              </AppText>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
