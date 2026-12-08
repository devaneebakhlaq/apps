import { Link, router } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../services/api';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors({ email: flat.email?.[0], password: flat.password?.[0] });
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
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView contentContainerClassName="flex-grow justify-center px-6 py-8">
          <View className="mb-8 items-center">
            <View className="mb-4">
              <BrandLogo size={68} />
            </View>
            <AppText variant="title">Welcome back</AppText>
            <AppText variant="body" muted className="mt-1 text-center">
              Sign in to access your PocketDocs vault
            </AppText>
          </View>

          <View className="gap-4">
            <Input
              label="Email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              leftIcon={<Mail size={18} color={Colors.light.textMuted} />}
              error={errors.email}
            />
            <Input
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              isPassword
              leftIcon={<Lock size={18} color={Colors.light.textMuted} />}
              error={errors.password}
            />

            <View className="items-end">
              <Link href="/(auth)/forgot-password">
                <AppText variant="label" className="text-[#16A36A]">
                  Forgot password?
                </AppText>
              </Link>
            </View>

            {errors.form ? (
              <View className="rounded-xl bg-[#FEE2E2] dark:bg-[#451A1A] p-3">
                <AppText variant="caption" className="text-[#DC2626] dark:text-[#FCA5A5]">
                  {errors.form}
                </AppText>
              </View>
            ) : null}

            <Button label="Sign In" onPress={onSubmit} loading={loading} className="mt-2" />
          </View>

          <View className="mt-8 flex-row items-center justify-center gap-1.5">
            <AppText variant="body" muted>
              New to PocketDocs?
            </AppText>
            <Link href="/(auth)/register">
              <AppText variant="subtitle" className="text-[#16A36A]">
                Create account
              </AppText>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
