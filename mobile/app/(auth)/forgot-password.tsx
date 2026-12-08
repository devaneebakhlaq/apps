import { Link, router } from 'expo-router';
import { ArrowLeft, Mail } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { api, ApiError } from '../../services/api';
import { safeGoBack } from '../../utils/navigation';

const forgotSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    const parsed = forgotSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.flatten().fieldErrors.email?.[0] ?? 'Invalid email');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await api.auth.forgotPassword(parsed.data.email);
      setSentMessage(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714] px-6 py-4">
      <Pressable onPress={() => safeGoBack('/(auth)/login')} className="mb-6 self-start p-1" hitSlop={8}>
        <ArrowLeft size={22} color={Colors.primary} />
      </Pressable>

      <AppText variant="title">Reset password</AppText>
      <AppText variant="body" muted className="mt-1 mb-6">
        Enter your email and we will send a password reset link.
      </AppText>

      <Input
        label="Email"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        leftIcon={<Mail size={18} color={Colors.light.textMuted} />}
        error={error}
      />

      {sentMessage ? (
        <View className="mt-4 rounded-2xl bg-[#E9F7EF] dark:bg-[#163426] p-4">
          <AppText variant="body" className="text-[#16A36A] dark:text-[#4ADE80]">
            {sentMessage}
          </AppText>
        </View>
      ) : null}

      <Button label="Send Reset Link" onPress={onSubmit} loading={loading} className="mt-5" />

      <View className="mt-6 items-center">
        <Link href="/(auth)/reset-password">
          <AppText variant="label" className="text-[#16A36A]">
            Already have a reset token?
          </AppText>
        </Link>
      </View>
    </SafeAreaView>
  );
}
