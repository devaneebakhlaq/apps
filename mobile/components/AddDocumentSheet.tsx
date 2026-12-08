import { BottomSheetBackdrop, BottomSheetModal, BottomSheetView } from '@gorhom/bottom-sheet';
import { router } from 'expo-router';
import { Camera, FileUp, ImagePlus } from 'lucide-react-native';
import React, { forwardRef, useCallback } from 'react';
import { Pressable, View } from 'react-native';
import { Colors } from '../constants/theme';
import { useAppTheme } from '../context/ThemeContext';
import { AppText } from './ui/Text';

export const AddDocumentSheet = forwardRef<BottomSheetModal>(function AddDocumentSheet(_props, ref) {
  const { palette } = useAppTheme();

  const renderBackdrop = useCallback(
    (props: React.ComponentProps<typeof BottomSheetBackdrop>) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.45} />
    ),
    [],
  );

  const navigateTo = (pathname: '/documents/scan' | '/documents/upload', mode?: string) => {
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
      backgroundStyle={{ backgroundColor: palette.surface, borderRadius: 28 }}
      handleIndicatorStyle={{ backgroundColor: palette.border, width: 42 }}
    >
      <BottomSheetView className="px-6 pt-2 pb-6 gap-3">
        <AppText variant="heading" className="mb-1">
          Add Document
        </AppText>

        <Pressable
          onPress={() => navigateTo('/documents/scan')}
          className="flex-row items-center gap-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#22302A] p-4"
        >
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#E9F7EF] dark:bg-[#163426]">
            <Camera size={22} color={Colors.primary} />
          </View>
          <View className="flex-1">
            <AppText variant="subtitle">Scan with Camera</AppText>
            <AppText variant="caption" muted>
              Capture one or more pages and assemble a PDF
            </AppText>
          </View>
        </Pressable>

        <Pressable
          onPress={() => navigateTo('/documents/upload', 'gallery')}
          className="flex-row items-center gap-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#22302A] p-4"
        >
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#E9F7EF] dark:bg-[#163426]">
            <ImagePlus size={22} color={Colors.primary} />
          </View>
          <View className="flex-1">
            <AppText variant="subtitle">Choose from Gallery</AppText>
            <AppText variant="caption" muted>
              Import JPG or PNG document photos
            </AppText>
          </View>
        </Pressable>

        <Pressable
          onPress={() => navigateTo('/documents/upload', 'file')}
          className="flex-row items-center gap-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#22302A] p-4"
        >
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#E9F7EF] dark:bg-[#163426]">
            <FileUp size={22} color={Colors.primary} />
          </View>
          <View className="flex-1">
            <AppText variant="subtitle">Upload PDF or File</AppText>
            <AppText variant="caption" muted>
              Up to 20 MB (PDF, JPG, PNG)
            </AppText>
          </View>
        </Pressable>
      </BottomSheetView>
    </BottomSheetModal>
  );
});
