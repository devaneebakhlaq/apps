import { router } from 'expo-router';
import { ArrowLeft, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { api, ApiError } from '../../services/api';
import { registerPushNotifications } from '../../services/push';
import { safeGoBack } from '../../utils/navigation';

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password required'),
    newPassword: z.string().min(8, 'Use at least 8 characters').max(100),
    confirmPassword: z.string().min(8, 'Confirm new password'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function SettingsScreen() {
  const { user, setUser, signOut } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [timezone, setTimezone] = useState(user?.timezone ?? 'UTC');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    user?.notificationsEnabled ?? true,
  );
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const saveProfile = async () => {
    setBusy('profile');
    setProfileMsg(null);
    try {
      const res = await api.users.updateProfile({
        fullName: fullName.trim(),
        timezone: timezone.trim() || 'UTC',
        notificationsEnabled,
      });
      setUser(res.user);
      if (notificationsEnabled) {
        void registerPushNotifications();
      }
      setProfileMsg('Profile saved');
    } catch (err) {
      setProfileMsg(err instanceof ApiError ? err.message : 'Unable to save profile');
    } finally {
      setBusy(null);
    }
  };

  const updatePassword = async () => {
    const parsed = passwordSchema.safeParse({ currentPassword, newPassword, confirmPassword });
    if (!parsed.success) {
      setPwError(parsed.error.issues[0]?.message ?? 'Invalid password input');
      return;
    }
    setPwError(null);
    setPwMsg(null);
    setBusy('password');
    try {
      const res = await api.users.changePassword(parsed.data);
      setPwMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(err instanceof ApiError ? err.message : 'Unable to change password');
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      setDeleteError('Enter your password to delete your account');
      return;
    }
    const perform = async () => {
      setBusy('delete');
      setDeleteError(null);
      try {
        await api.users.deleteAccount(deletePassword);
        await signOut();
        router.replace('/(auth)/login');
      } catch (err) {
        setDeleteError(err instanceof ApiError ? err.message : 'Could not delete account');
      } finally {
        setBusy(null);
      }
    };

    if (Platform.OS === 'web') {
      await perform();
      return;
    }
    Alert.alert(
      'Delete account permanently',
      'All documents, reminders, and stored files will be erased immediately.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void perform() },
      ],
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]">
      <View className="flex-row items-center gap-3 px-5 py-3">
        <Pressable onPress={() => safeGoBack('/(tabs)/home')} hitSlop={8}>
          <ArrowLeft size={22} color={Colors.primary} />
        </Pressable>
        <AppText variant="heading">Settings</AppText>
      </View>

      <ScrollView contentContainerClassName="px-5 pb-12 gap-5">
        <Card className="gap-3.5">
          <AppText variant="subtitle">Account & Timezone</AppText>
          <Input label="Full Name" value={fullName} onChangeText={setFullName} />
          <Input
            label="Timezone (IANA)"
            placeholder="e.g. America/New_York"
            value={timezone}
            onChangeText={setTimezone}
          />
          <View className="flex-row items-center justify-between pt-1">
            <View className="flex-1 pr-3">
              <AppText variant="label">Push & Reminder Alerts</AppText>
              <AppText variant="caption" muted>
                Send expiry reminders using your timezone
              </AppText>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ true: Colors.primary }}
            />
          </View>
          {profileMsg ? (
            <AppText variant="caption" className="text-[#16A36A]">
              {profileMsg}
            </AppText>
          ) : null}
          <Button
            label="Save Profile"
            loading={busy === 'profile'}
            onPress={() => void saveProfile()}
          />
        </Card>

        <Card className="gap-3.5">
          <AppText variant="subtitle">Change Password</AppText>
          <Input
            label="Current password"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            isPassword
          />
          <Input
            label="New password"
            value={newPassword}
            onChangeText={setNewPassword}
            isPassword
          />
          <Input
            label="Confirm new password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            isPassword
          />
          {pwError ? (
            <AppText variant="caption" className="text-[#DC2626]">
              {pwError}
            </AppText>
          ) : null}
          {pwMsg ? (
            <AppText variant="caption" className="text-[#16A36A]">
              {pwMsg}
            </AppText>
          ) : null}
          <Button
            label="Update Password"
            variant="secondary"
            loading={busy === 'password'}
            onPress={() => void updatePassword()}
          />
        </Card>

        <Card className="gap-3 border-[#FCA5A5]">
          <View className="flex-row items-center gap-2">
            <Trash2 size={18} color="#DC2626" />
            <AppText variant="subtitle" className="text-[#DC2626]">
              Danger Zone
            </AppText>
          </View>
          <AppText variant="caption" muted>
            Deleting your account permanently removes all database records and stored files.
          </AppText>
          <Input
            label="Confirm with password"
            value={deletePassword}
            onChangeText={setDeletePassword}
            isPassword
            error={deleteError}
          />
          <Button
            label="Delete Account"
            variant="danger"
            loading={busy === 'delete'}
            onPress={() => void handleDeleteAccount()}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
