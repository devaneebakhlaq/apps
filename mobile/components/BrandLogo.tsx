import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Colors, Fonts } from '../constants/theme';
import { useAppTheme } from '../context/ThemeContext';
import { AppText } from './ui/Text';

export function BrandLogo({
  size = 44,
  showWordmark = false,
  subtitle,
}: {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}) {
  const { isDark } = useAppTheme();

  return (
    <View className="flex-row items-center gap-3">
      <View
        style={{
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.24),
          shadowColor: Colors.primary,
          shadowOpacity: 0.45,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        }}
      >
        <Svg width={size} height={size} viewBox="0 0 512 512">
          <Defs>
            <LinearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#3EE6A8" />
              <Stop offset="0.55" stopColor="#10B981" />
              <Stop offset="1" stopColor="#047857" />
            </LinearGradient>
            <RadialGradient id="shine" cx="0.25" cy="0.1" r="0.8">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.35" />
              <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
            <LinearGradient id="pocket" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="1" stopColor="#D1FAE5" />
            </LinearGradient>
            <LinearGradient id="docg" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="1" stopColor="#ECFDF5" />
            </LinearGradient>
          </Defs>
          <Rect width="512" height="512" rx="118" fill="url(#bg)" />
          <Rect width="512" height="512" rx="118" fill="url(#shine)" />
          <Path
            d="M176 92 h118 l58 58 v170 a22 22 0 0 1 -22 22 h-154 a22 22 0 0 1 -22 -22 v-206 a22 22 0 0 1 22 -22z"
            fill="url(#docg)"
            transform="rotate(-8 256 230)"
          />
          <Path
            d="M294 92 v40 a18 18 0 0 0 18 18 h40z"
            fill="#A7F3D0"
            transform="rotate(-8 256 230)"
          />
          <Rect
            x="186"
            y="150"
            width="88"
            height="14"
            rx="7"
            fill="#10B981"
            transform="rotate(-8 256 230)"
          />
          <Rect
            x="186"
            y="180"
            width="128"
            height="12"
            rx="6"
            fill="#A7F3D0"
            transform="rotate(-8 256 230)"
          />
          <Rect
            x="186"
            y="204"
            width="104"
            height="12"
            rx="6"
            fill="#A7F3D0"
            transform="rotate(-8 256 230)"
          />
          <Path
            d="M112 236 h288 v104 c0 44 -30 74 -72 88 l-72 24 l-72 -24 c-42 -14 -72 -44 -72 -88z"
            fill="url(#pocket)"
          />
          <Path
            d="M134 258 h244 v80 c0 34 -23 57 -56 68 l-66 22 l-66 -22 c-33 -11 -56 -34 -56 -68z"
            fill="none"
            stroke="#10B981"
            strokeWidth="5"
            strokeDasharray="12 10"
            strokeLinecap="round"
            opacity="0.75"
          />
          <Path
            d="M256 290 l42 16 v28 c0 26 -18 46 -42 56 c-24 -10 -42 -30 -42 -56 v-28z"
            fill="#059669"
          />
          <Path
            d="M238 338 l13 13 l25 -27"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
      {showWordmark ? (
        <View>
          <Text
            style={{
              fontFamily: Fonts.soraBold,
              fontSize: size >= 56 ? 24 : 18,
              letterSpacing: -0.8,
              color: isDark ? Colors.dark.text : Colors.light.text,
            }}
          >
            Pocket
            <Text style={{ color: isDark ? Colors.primaryBright : Colors.primaryPressed }}>
              Docs
            </Text>
          </Text>
          {subtitle ? (
            <AppText variant="caption" muted>
              {subtitle}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
