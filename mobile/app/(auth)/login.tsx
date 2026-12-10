import { Link, router } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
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

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginScreen() {
  const { signIn } = useAuth();
  const { isDark } = useAppTheme();
  const palette = isDark ? Colors.dark : Colors.light;
  const accent = isDark ? Colors.primaryBright : Colors.primaryPressed;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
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
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors({ email: flat.email?.[0], password: flat.password?.[0] });
      triggerShake();
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await signIn(parsed.data.email, parsed.data.password);
      router.replace('/(tabs)/home');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Unable to sign in right now';
      setErrors({ form: message });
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
          <View className="mb-7 items-center gap-3">
            <BrandLogo size={64} />
            <AppText variant="title" className="text-center mt-1">
              Welcome back
            </AppText>
            <AppText variant="body" muted className="text-center">
              Sign in to access your PocketDocs vault
            </AppText>
          </View>

          <GlassView radius={28} padding={20}>
            <View className="gap-4">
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
                placeholder="Enter your password"
                value={password}
                onChangeText={setPassword}
                isPassword
                leftIcon={<Lock size={18} color={palette.textMuted} />}
                error={errors.password}
              />

              <View className="items-end">
                <Link href="/(auth)/forgot-password">
                  <AppText variant="label" style={{ color: accent }}>
                    Forgot password?
                  </AppText>
                </Link>
              </View>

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

              <Button label="Sign In" onPress={onSubmit} loading={loading} />
            </View>
          </GlassView>

          <View className="mt-7 flex-row items-center justify-center gap-1.5">
            <AppText variant="body" muted>
              New to PocketDocs?
            </AppText>
            <Link href="/(auth)/register">
              <AppText variant="subtitle" style={{ color: accent }}>
                Create account
              </AppText>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
