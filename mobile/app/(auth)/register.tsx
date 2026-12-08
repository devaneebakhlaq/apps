import { Link, router } from 'expo-router';
import { Lock, Mail, User as UserIcon } from 'lucide-react-native';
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
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [loading, setLoading] = useState(false);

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
          <View className="mb-7 gap-3">
            <BrandLogo size={42} showWordmark />
            <AppText variant="title">Create account</AppText>
            <AppText variant="body" muted className="mt-1">
              Keep every important document organized and searchable
            </AppText>
          </View>

          <View className="gap-4">
            <Input
              label="Full name"
              placeholder="Alex Morgan"
              value={fullName}
              onChangeText={setFullName}
              leftIcon={<UserIcon size={18} color={Colors.light.textMuted} />}
              error={errors.fullName}
            />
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
              placeholder="At least 8 characters"
              value={password}
              onChangeText={setPassword}
              isPassword
              leftIcon={<Lock size={18} color={Colors.light.textMuted} />}
              error={errors.password}
            />
            <Input
              label="Confirm password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              isPassword
              leftIcon={<Lock size={18} color={Colors.light.textMuted} />}
              error={errors.confirmPassword}
            />

            {errors.form ? (
              <View className="rounded-xl bg-[#FEE2E2] dark:bg-[#451A1A] p-3">
                <AppText variant="caption" className="text-[#DC2626] dark:text-[#FCA5A5]">
                  {errors.form}
                </AppText>
              </View>
            ) : null}

            <Button label="Create Account" onPress={onSubmit} loading={loading} className="mt-2" />
          </View>

          <View className="mt-8 flex-row items-center justify-center gap-1.5">
            <AppText variant="body" muted>
              Already have an account?
            </AppText>
            <Link href="/(auth)/login">
              <AppText variant="subtitle" className="text-[#16A36A]">
                Sign in
              </AppText>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
