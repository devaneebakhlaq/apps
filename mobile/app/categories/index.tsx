import { router } from 'expo-router';
import { ArrowLeft, Folder, Plus, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { api, ApiError, type Category } from '../../services/api';
import { safeGoBack } from '../../utils/navigation';

const PALETTE = ['#16A36A', '#0F766E', '#0284C7', '#D97706', '#7C3AED', '#DC2626'];

export default function CategoriesScreen() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [color, setColor] = useState(PALETTE[0]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.categories.list();
      setCategories(res.data);
    } catch {
      setError('Unable to load categories');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const addCategory = async () => {
    if (name.trim().length < 2) {
      setError('Category name must be at least 2 characters');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await api.categories.create({ name: name.trim(), color });
      setName('');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create category');
    } finally {
      setSaving(false);
    }
  };

  const removeCategory = async (id: string) => {
    try {
      await api.categories.remove(id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete category');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]">
      <View className="flex-row items-center gap-3 px-5 py-3">
        <Pressable onPress={() => safeGoBack('/(tabs)/home')} hitSlop={8}>
          <ArrowLeft size={22} color={Colors.primary} />
        </Pressable>
        <AppText variant="heading">Categories</AppText>
      </View>

      <ScrollView contentContainerClassName="px-5 pb-12 gap-4">
        <Card className="gap-3">
          <AppText variant="subtitle">New custom category</AppText>
          <Input
            placeholder="e.g. Travel & Visas"
            value={name}
            onChangeText={setName}
            error={error}
          />
          <View className="flex-row items-center gap-2.5">
            {PALETTE.map((hex) => (
              <Pressable
                key={hex}
                onPress={() => setColor(hex)}
                style={{ backgroundColor: hex }}
                className={`h-8 w-8 rounded-full ${color === hex ? 'border-4 border-white dark:border-[#1A2520]' : ''}`}
              />
            ))}
          </View>
          <Button
            label="Add Category"
            loading={saving}
            icon={<Plus size={16} color="#FFFFFF" />}
            onPress={() => void addCategory()}
          />
        </Card>

        <View className="gap-2.5">
          {categories.map((cat) => (
            <Card key={cat.id} className="flex-row items-center justify-between p-3.5">
              <View className="flex-row items-center gap-3 flex-1">
                <View
                  style={{ backgroundColor: `${cat.color}20` }}
                  className="h-10 w-10 items-center justify-center rounded-xl"
                >
                  <Folder size={18} color={cat.color} />
                </View>
                <View className="flex-1">
                  <AppText variant="subtitle" numberOfLines={1}>
                    {cat.name}
                  </AppText>
                </View>
              </View>
              {cat.isSystem ? (
                <Badge label="System" tone="neutral" />
              ) : (
                <Pressable onPress={() => void removeCategory(cat.id)} hitSlop={8}>
                  <Trash2 size={18} color="#DC2626" />
                </Pressable>
              )}
            </Card>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
