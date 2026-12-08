import { router } from 'expo-router';
import { BellRing, FileCheck2, Sparkles } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { Dimensions, FlatList, Pressable, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/ui/Button';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    key: 'vault',
    title: 'Your private document vault',
    description:
      'Scan multi-page IDs, contracts, and certificates or upload PDFs with encrypted private storage.',
    Icon: FileCheck2,
  },
  {
    key: 'ai',
    title: 'Instant field extraction',
    description:
      'Gemini reads dates, issuing authorities, and reference numbers, and lets you review every field.',
    Icon: Sparkles,
  },
  {
    key: 'reminders',
    title: 'Never miss a renewal',
    description:
      'Set 30, 15, 7, or 1-day expiry alerts in your timezone and ask your vault questions anytime.',
    Icon: BellRing,
  },
];

export default function OnboardingScreen() {
  const { completeOnboarding } = useAuth();
  const listRef = useRef<FlatList>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index?: number | null }> }) => {
      if (viewableItems[0]?.index != null) {
        setActiveIndex(viewableItems[0].index);
      }
    },
  ).current;

  const finish = async () => {
    await completeOnboarding();
    router.replace('/(auth)/login');
  };

  const next = async () => {
    if (activeIndex < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    } else {
      await finish();
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]">
      <View className="flex-row items-center justify-between px-6 pt-3">
        <BrandLogo size={34} showWordmark />
        <Pressable onPress={finish} hitSlop={8}>
          <AppText variant="label" className="text-[#16A36A]">
            Skip
          </AppText>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
        renderItem={({ item }) => {
          const Icon = item.Icon;
          return (
            <View style={{ width }} className="flex-1 items-center justify-center px-8">
              <Animated.View
                entering={ZoomIn.springify().damping(16)}
                className="mb-8 h-32 w-32 items-center justify-center rounded-[36px] bg-[#E9F7EF] dark:bg-[#163426]"
              >
                <Icon size={56} color={Colors.primary} />
              </Animated.View>
              <AppText variant="title" className="text-center mb-3">
                {item.title}
              </AppText>
              <AppText variant="body" muted className="text-center max-w-[310px]">
                {item.description}
              </AppText>
            </View>
          );
        }}
      />

      <View className="px-6 pb-8 gap-6">
        <View className="flex-row items-center justify-center gap-2">
          {SLIDES.map((slide, idx) => (
            <View
              key={slide.key}
              className={`h-2.5 rounded-full ${
                idx === activeIndex
                  ? 'w-7 bg-[#16A36A]'
                  : 'w-2.5 bg-[#CBD5E1] dark:bg-[#2B3A33]'
              }`}
            />
          ))}
        </View>
        <Button
          label={activeIndex === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          onPress={next}
        />
      </View>
    </SafeAreaView>
  );
}
