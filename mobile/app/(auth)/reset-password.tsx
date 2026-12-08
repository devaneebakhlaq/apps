import { router, useLocalSearchParams } from 'expo-router';
import { KeyRound, Lock } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { api, ApiError } from '../../services/api';

const resetSchema = z
  .object({
    token: z.string().trim().min(10, 'Enter the reset token from your email'),
    password: z.string().min(8, 'Use at least 8 characters').max(100),
    confirmPassword: z.string().min(8, 'Confirm your password'),
  })
  .refine((val) => val.password === val.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ token?: string }>();
  const [token, setToken] = useState(params.token ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    const parsed = resetSchema.safeParse({ token, password, confirmPassword });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors({
        token: flat.token?.[0],
        password: flat.password?.[0],
        confirmPassword: flat.confirmPassword?.[0],
      });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      const res = await api.auth.resetPassword(parsed.data);
      setSuccess(res.message);
      setTimeout(() => router.replace('/(auth)/login'), 1200);
    } catch (err) {
      setErrors({ form: err instanceof ApiError ? err.message : 'Unable to reset password' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]">
      <ScrollView contentContainerClassName="flex-grow justify-center px-6 py-8 gap-4">
        <AppText variant="title">Set new password</AppText>
        <AppText variant="body" muted>
          Choose a strong new password for your PocketDocs account.
        </AppText>

        <Input
          label="Reset token"
          placeholder="Paste token from reset link"
          value={token}
          onChangeText={setToken}
          autoCapitalize="none"
          leftIcon={<KeyRound size={18} color={Colors.light.textMuted} />}
          error={errors.token}
        />
        <Input
          label="New password"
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

        {success ? (
          <View className="rounded-xl bg-[#E9F7EF] dark:bg-[#163426] p-3">
            <AppText variant="caption" className="text-[#16A36A] dark:text-[#4ADE80]">
              {success}
            </AppText>
          </View>
        ) : null}

        <Button label="Update Password" onPress={onSubmit} loading={loading} />
      </ScrollView>
    </SafeAreaView>
  );
}
