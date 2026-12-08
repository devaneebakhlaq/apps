import React from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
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
  return (
    <View className="flex-row items-center gap-3">
      <View
        style={{ width: size, height: size, borderRadius: Math.round(size * 0.27) }}
        className="items-center justify-center bg-[#16A36A] shadow-sm"
      >
        <Svg width={Math.round(size * 0.62)} height={Math.round(size * 0.62)} viewBox="0 0 32 32" fill="none">
          <Path
            d="M8 4.5C8 3.67157 8.67157 3 9.5 3H18.5L24.5 9V25.5C24.5 26.3284 23.8284 27 23 27H9.5C8.67157 27 8 26.3284 8 25.5V4.5Z"
            fill="#FFFFFF"
          />
          <Path d="M18.5 3V9H24.5L18.5 3Z" fill="#BBF7D0" />
          <Rect x="11" y="13" width="8.5" height="2" rx="1" fill="#16A36A" />
          <Rect x="11" y="17.5" width="6" height="2" rx="1" fill="#86EFAC" />
          <Path
            d="M22.5 17.5L27 19.5V23.2C27 25.8 25.1 28.1 22.5 29C19.9 28.1 18 25.8 18 23.2V19.5L22.5 17.5Z"
            fill="#17221D"
          />
          <Path
            d="M20.6 23.2L21.9 24.5L24.6 21.8"
            stroke="#4ADE80"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
      {showWordmark ? (
        <View>
          <AppText variant="heading" className="leading-6">
            PocketDocs
          </AppText>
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
