import { router, useLocalSearchParams } from 'expo-router';
import { KeyRound, Lock } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/ui/Button';
import { GlassView } from '../../components/ui/GlassView';
import { Input } from '../../components/ui/Input';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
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
  const { isDark } = useAppTheme();
  const palette = isDark ? Colors.dark : Colors.light;
  const accent = isDark ? Colors.primaryBright : Colors.primaryPressed;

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
    <SafeAreaView className="flex-1 bg-transparent">
      <ScrollView contentContainerClassName="flex-grow justify-center px-5 py-8 gap-5">
        <View className="items-center gap-2.5">
          <BrandLogo size={56} />
          <AppText variant="title" className="text-center mt-1">
            Set new password
          </AppText>
          <AppText variant="body" muted className="text-center">
            Choose a strong new password for your PocketDocs account.
          </AppText>
        </View>

        <GlassView radius={28} padding={20}>
          <View className="gap-4">
            <Input
              label="Reset token"
              placeholder="Paste token from reset link"
              value={token}
              onChangeText={setToken}
              autoCapitalize="none"
              leftIcon={<KeyRound size={18} color={palette.textMuted} />}
              error={errors.token}
            />
            <Input
              label="New password"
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
              <View className="rounded-2xl border border-[#FB7185]/40 bg-[#FB7185]/15 p-3">
                <AppText variant="caption" style={{ color: Colors.status.expired }}>
                  {errors.form}
                </AppText>
              </View>
            ) : null}

            {success ? (
              <View className="rounded-2xl border border-[#34D399]/35 bg-[#34D399]/15 p-3">
                <AppText variant="caption" style={{ color: accent }}>
                  {success}
                </AppText>
              </View>
            ) : null}

            <Button label="Update Password" onPress={onSubmit} loading={loading} />
          </View>
        </GlassView>
      </ScrollView>
    </SafeAreaView>
  );
}
