import { BottomSheetBackdrop, BottomSheetModal, BottomSheetView } from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Camera, FileUp, ImagePlus } from 'lucide-react-native';
import React, { forwardRef, useCallback } from 'react';
import { Pressable, View } from 'react-native';
import { Colors } from '../constants/theme';
import { useAppTheme } from '../context/ThemeContext';
import { GlassView } from './ui/GlassView';
import { IconBadge } from './ui/IconBadge';
import { AppText } from './ui/Text';

export const AddDocumentSheet = forwardRef<BottomSheetModal>(function AddDocumentSheet(_props, ref) {
  const { isDark } = useAppTheme();
  const accent = isDark ? Colors.primaryBright : Colors.primaryPressed;

  const renderBackdrop = useCallback(
    (props: React.ComponentProps<typeof BottomSheetBackdrop>) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} />
    ),
    [],
  );

  const renderBackground = useCallback(
    (props: { style?: object }) => (
      <GlassView
        radius={28}
        intensity={55}
        style={[
          props.style,
          { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
        ]}
      />
    ),
    [],
  );

  const navigateTo = (pathname: '/documents/scan' | '/documents/upload', mode?: string) => {
    void Haptics.selectionAsync().catch(() => undefined);
    if (ref && typeof ref !== 'function') {
      ref.current?.dismiss();
    }
    router.push(mode ? { pathname, params: { mode } } : pathname);
  };

  return (
    <BottomSheetModal
      ref={ref}
      enableDynamicSizing
      backdropComponent={renderBackdrop}
      backgroundComponent={renderBackground}
      handleIndicatorStyle={{
        backgroundColor: isDark ? 'rgba(255,255,255,0.30)' : 'rgba(11,31,23,0.22)',
        width: 40,
        height: 5,
      }}
    >
      <BottomSheetView className="px-5 pt-2 pb-8 gap-3">
        <AppText variant="heading" className="mb-1">
          Add Document
        </AppText>

        <Pressable onPress={() => navigateTo('/documents/scan')}>
          <GlassView radius={20} padding={14} useBlur={false}>
            <View className="flex-row items-center gap-3.5">
              <IconBadge icon={<Camera size={21} color={accent} />} size={46} />
              <View className="flex-1">
                <AppText variant="subtitle">Scan with Camera</AppText>
                <AppText variant="caption" muted>
                  Capture up to 12 pages and assemble a PDF
                </AppText>
              </View>
            </View>
          </GlassView>
        </Pressable>

        <Pressable onPress={() => navigateTo('/documents/upload', 'gallery')}>
          <GlassView radius={20} padding={14} useBlur={false}>
            <View className="flex-row items-center gap-3.5">
              <IconBadge icon={<ImagePlus size={21} color={accent} />} size={46} />
              <View className="flex-1">
                <AppText variant="subtitle">Choose from Gallery</AppText>
                <AppText variant="caption" muted>
                  Import JPG or PNG document photos
                </AppText>
              </View>
            </View>
          </GlassView>
        </Pressable>

        <Pressable onPress={() => navigateTo('/documents/upload', 'file')}>
          <GlassView radius={20} padding={14} useBlur={false}>
            <View className="flex-row items-center gap-3.5">
              <IconBadge icon={<FileUp size={21} color={accent} />} size={46} />
              <View className="flex-1">
                <AppText variant="subtitle">Upload PDF or File</AppText>
                <AppText variant="caption" muted>
                  PDF, JPG or PNG · max 4 MB · max 12 pages
                </AppText>
              </View>
            </View>
          </GlassView>
        </Pressable>
      </BottomSheetView>
    </BottomSheetModal>
  );
});
