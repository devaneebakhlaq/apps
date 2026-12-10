import { Link } from 'expo-router';
import { ArrowLeft, Mail } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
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
import { safeGoBack } from '../../utils/navigation';

const forgotSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export default function ForgotPasswordScreen() {
  const { isDark } = useAppTheme();
  const palette = isDark ? Colors.dark : Colors.light;
  const accent = isDark ? Colors.primaryBright : Colors.primaryPressed;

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
    <SafeAreaView className="flex-1 bg-transparent px-5 py-4">
      <Pressable onPress={() => safeGoBack('/(auth)/login')} className="mb-4 self-start p-1" hitSlop={8}>
        <GlassView radius={14} contentStyle={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
          <ArrowLeft size={20} color={accent} />
        </GlassView>
      </Pressable>

      <ScrollView contentContainerClassName="flex-grow justify-center pb-10">
        <View className="items-center mb-6 gap-2.5">
          <BrandLogo size={56} />
          <AppText variant="title" className="text-center mt-1">
            Reset password
          </AppText>
          <AppText variant="body" muted className="text-center">
            Enter your email and we will send a password reset link.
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
              error={error}
            />

            {sentMessage ? (
              <View className="rounded-2xl border border-[#34D399]/35 bg-[#34D399]/15 p-4">
                <AppText variant="body" style={{ color: accent }}>
                  {sentMessage}
                </AppText>
              </View>
            ) : null}

            <Button label="Send Reset Link" onPress={onSubmit} loading={loading} />
          </View>
        </GlassView>

        <View className="mt-6 items-center">
          <Link href="/(auth)/reset-password">
            <AppText variant="label" style={{ color: accent }}>
              Already have a reset token?
            </AppText>
          </Link>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
