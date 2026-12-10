import { router } from 'expo-router';
import { BellRing, FileCheck2, Sparkles } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Dimensions, FlatList, Pressable, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/ui/Button';
import { IconBadge } from '../../components/ui/IconBadge';
import { AppText } from '../../components/ui/Text';
import { Colors, Fonts } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    key: 'vault',
    title: 'Your private document vault',
    description:
      'Scan multi-page IDs, contracts, and certificates or upload PDFs with private cloud storage.',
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

function FloatingBadge({ Icon }: { Icon: typeof FileCheck2 }) {
  const { isDark } = useAppTheme();
  const reduced = useReducedMotion();
  const ty = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    ty.value = withRepeat(withTiming(-6, { duration: 1600 }), -1, true);
  }, [reduced, ty]);

  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: ty.value }] }));
  const color = isDark ? Colors.primaryBright : Colors.primaryPressed;

  return (
    <Animated.View style={anim} className="mb-8">
      <IconBadge icon={<Icon size={44} color={color} />} size={96} glow />
    </Animated.View>
  );
}

function PageDot({ index, scrollX }: { index: number; scrollX: SharedValue<number> }) {
  const { isDark } = useAppTheme();
  const style = useAnimatedStyle(() => {
    const w = interpolate(
      scrollX.value,
      [(index - 1) * width, index * width, (index + 1) * width],
      [8, 24, 8],
      Extrapolation.CLAMP,
    );
    const op = interpolate(
      scrollX.value,
      [(index - 1) * width, index * width, (index + 1) * width],
      [0.25, 1, 0.25],
      Extrapolation.CLAMP,
    );
    return { width: w, opacity: op };
  });

  return (
    <Animated.View
      style={[
        {
          height: 8,
          borderRadius: 4,
          backgroundColor: isDark ? Colors.primaryBright : Colors.primary,
        },
        style,
      ]}
    />
  );
}

export default function OnboardingScreen() {
  const { completeOnboarding } = useAuth();
  const { isDark } = useAppTheme();
  const listRef = useRef<FlatList>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollX = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.value = event.contentOffset.x;
  });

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

  const accent = isDark ? Colors.primaryBright : Colors.primaryPressed;

  return (
    <SafeAreaView className="flex-1 bg-transparent">
      <View className="flex-row items-center justify-between px-6 pt-3">
        <BrandLogo size={34} showWordmark />
        <Pressable onPress={finish} hitSlop={8}>
          <AppText variant="label" style={{ color: accent }}>
            Skip
          </AppText>
        </Pressable>
      </View>

      <Animated.FlatList
        ref={listRef as React.RefObject<Animated.FlatList<typeof SLIDES[number]>>}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
        renderItem={({ item }) => (
          <View style={{ width }} className="flex-1 items-center justify-center px-8">
            <FloatingBadge Icon={item.Icon} />
            <AppText
              className="text-center mb-3"
              style={{
                fontFamily: Fonts.soraBold,
                fontSize: 28,
                lineHeight: 34,
                letterSpacing: -0.6,
                color: isDark ? Colors.dark.text : Colors.light.text,
              }}
            >
              {item.title}
            </AppText>
            <AppText variant="body" muted className="text-center max-w-[310px]">
              {item.description}
            </AppText>
          </View>
        )}
      />

      <View className="px-6 pb-8 gap-6">
        <View className="flex-row items-center justify-center gap-2">
          {SLIDES.map((slide, idx) => (
            <PageDot key={slide.key} index={idx} scrollX={scrollX} />
          ))}
        </View>
        <Button
          label={activeIndex === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          onPress={next}
        />
      </View>
    </SafeAreaView>
  );
}
