import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { ChevronRight, FileText, MessageSquarePlus, Send, Sparkles } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  FadeInUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { GlassView } from '../../components/ui/GlassView';
import { IconBadge } from '../../components/ui/IconBadge';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { AppText } from '../../components/ui/Text';
import { Colors, Fonts, Gradients } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { api, ApiError, type AiConversation, type AiMessage } from '../../services/api';

const STARTERS = [
  'Which of my documents expire soon?',
  'What is my passport reference number?',
  'Summarize my insurance or financial records.',
];

function TypingDots() {
  const { isDark } = useAppTheme();
  const reduced = useReducedMotion();
  const d1 = useSharedValue(0);
  const d2 = useSharedValue(0);
  const d3 = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    const bounce = (delay: number) =>
      withDelay(
        delay,
        withRepeat(
          withSequence(withTiming(-5, { duration: 280 }), withTiming(0, { duration: 280 })),
          -1,
          false,
        ),
      );
    d1.value = bounce(0);
    d2.value = bounce(140);
    d3.value = bounce(280);
  }, [d1, d2, d3, reduced]);

  const s1 = useAnimatedStyle(() => ({ transform: [{ translateY: d1.value }] }));
  const s2 = useAnimatedStyle(() => ({ transform: [{ translateY: d2.value }] }));
  const s3 = useAnimatedStyle(() => ({ transform: [{ translateY: d3.value }] }));
  const dotColor = isDark ? Colors.primaryBright : Colors.primaryPressed;

  return (
    <GlassView radius={20} padding={14} style={{ alignSelf: 'flex-start', borderBottomLeftRadius: 6 }}>
      <View className="flex-row items-center gap-1.5 px-1 py-1">
        {[s1, s2, s3].map((st, idx) => (
          <Animated.View
            key={idx}
            style={[
              { width: 7, height: 7, borderRadius: 4, backgroundColor: dotColor },
              st,
            ]}
          />
        ))}
      </View>
    </GlassView>
  );
}

export default function AssistantScreen() {
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const palette = isDark ? Colors.dark : Colors.light;
  const accentColor = isDark ? Colors.primaryBright : Colors.primaryPressed;
  const listRef = useRef<FlatList<AiMessage>>(null);

  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pulse = useSharedValue(1);
  useEffect(() => {
    if (reducedMotion) return;
    pulse.value = withRepeat(withTiming(1.06, { duration: 1600 }), -1, true);
  }, [pulse, reducedMotion]);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.ai.conversations();
      setConversations(res.data);
    } catch {
      // ignore transient error
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadConversations();
    }, [loadConversations]),
  );

  const openConversation = async (id: string) => {
    setActiveConversationId(id);
    setError(null);
    try {
      const res = await api.ai.messages(id);
      setMessages(res.messages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load thread');
    }
  };

  const startNewThread = () => {
    setActiveConversationId(undefined);
    setMessages([]);
    setError(null);
  };

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? draft).trim();
    if (!content || sending) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    if (!textOverride) setDraft('');
    setError(null);

    const optimisticUser: AiMessage = {
      id: `local-${Date.now()}`,
      conversationId: activeConversationId ?? 'new',
      role: 'user',
      content,
      documentReferences: [],
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setSending(true);

    try {
      const res = await api.ai.chat(content, activeConversationId);
      setActiveConversationId(res.conversationId);
      setMessages((prev) => [...prev, res.message]);
      void loadConversations();
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Assistant request failed');
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-transparent" edges={['top']}>
      <View className="px-5 pt-3">
        <ScreenHeader
          title="Assistant"
          rightAction={
            <Chip
              label="New chat"
              icon={<MessageSquarePlus size={14} color={accentColor} />}
              onPress={startNewThread}
            />
          }
        />
      </View>

      {conversations.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="px-5 gap-2 pb-2"
          className="max-h-12"
        >
          {conversations.slice(0, 8).map((conv) => (
            <Chip
              key={conv.id}
              label={conv.title.length > 22 ? `${conv.title.slice(0, 22)}…` : conv.title}
              active={conv.id === activeConversationId}
              onPress={() => void openConversation(conv.id)}
            />
          ))}
        </ScrollView>
      ) : null}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <View className="flex-1 px-5">
          {messages.length === 0 ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingTop: 8, paddingBottom: 16, gap: 12 }}
            >
              <GlassView radius={28} padding={24} contentStyle={{ alignItems: 'center' }}>
                <Animated.View style={pulseStyle} className="mb-4">
                  <IconBadge
                    icon={<Sparkles size={30} color={accentColor} />}
                    size={72}
                    glow
                  />
                </Animated.View>
                <AppText
                  className="text-center mb-1.5"
                  style={{ fontFamily: Fonts.soraSemiBold, fontSize: 20, lineHeight: 26, color: palette.text }}
                >
                  Ask your document vault
                </AppText>
                <AppText variant="caption" muted className="text-center max-w-[270px]">
                  Answers come only from your uploaded documents, with the source file cited.
                </AppText>
              </GlassView>

              <AppText variant="section" className="mt-2">
                Suggested
              </AppText>
              {STARTERS.map((prompt, idx) => (
                <Card
                  key={prompt}
                  delay={idx * 60}
                  radius={20}
                  padding={15}
                  onPress={() => void sendMessage(prompt)}
                >
                  <View className="flex-row items-center gap-3">
                    <Sparkles size={17} color={accentColor} />
                    <AppText variant="subtitle" className="flex-1 text-[14.5px]">
                      {prompt}
                    </AppText>
                    <ChevronRight size={17} color={palette.textFaint} />
                  </View>
                </Card>
              ))}
            </ScrollView>
          ) : (
            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingVertical: 12, gap: 10 }}
              ListFooterComponent={sending ? <TypingDots /> : undefined}
              renderItem={({ item }) => {
                const isUser = item.role === 'user';
                return (
                  <Animated.View
                    entering={FadeInUp.springify().damping(18)}
                    style={{ maxWidth: '88%', alignSelf: isUser ? 'flex-end' : 'flex-start' }}
                  >
                    {isUser ? (
                      <View
                        style={{
                          borderRadius: 20,
                          borderBottomRightRadius: 6,
                          overflow: 'hidden',
                          paddingHorizontal: 16,
                          paddingVertical: 12,
                        }}
                      >
                        <LinearGradient
                          colors={Gradients.primary}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                        <AppText
                          variant="body"
                          style={{ color: '#04130D', fontFamily: Fonts.jakartaMedium }}
                        >
                          {item.content}
                        </AppText>
                      </View>
                    ) : (
                      <GlassView
                        radius={20}
                        padding={14}
                        contentStyle={{ borderBottomLeftRadius: 6 }}
                      >
                        <AppText variant="body">{item.content}</AppText>
                      </GlassView>
                    )}

                    {!isUser && item.documentReferences.length > 0 ? (
                      <View className="mt-2 flex-row flex-wrap gap-1.5">
                        {item.documentReferences.map((docId, idx) => (
                          <Chip
                            key={docId}
                            label={`Source ${idx + 1}`}
                            icon={<FileText size={12} color={accentColor} />}
                            onPress={() => router.push(`/documents/${docId}`)}
                          />
                        ))}
                      </View>
                    ) : null}
                  </Animated.View>
                );
              }}
            />
          )}
        </View>

        {error ? (
          <View className="mx-5 mb-2 rounded-2xl border border-[#FCA5A5] dark:border-[#991B1B] bg-[#FEE2E2] dark:bg-[#451A1A] p-3">
            <AppText variant="caption" className="text-[#DC2626] dark:text-[#FCA5A5]">
              {error}
            </AppText>
          </View>
        ) : null}

        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 6,
            paddingBottom: Math.max(insets.bottom, 8) + 86,
          }}
        >
          <GlassView
            radius={29}
            intensity={50}
            contentStyle={{
              height: 58,
              flexDirection: 'row',
              alignItems: 'center',
              paddingLeft: 18,
              paddingRight: 6,
              gap: 8,
            }}
          >
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={() => void sendMessage()}
              placeholder="Ask about dates, numbers..."
              placeholderTextColor={palette.textFaint}
              returnKeyType="send"
              className="flex-1"
              style={{
                fontFamily: Fonts.jakartaRegular,
                fontSize: 15,
                color: palette.text,
              }}
            />
            <Pressable
              accessibilityLabel="Send message"
              onPress={() => void sendMessage()}
              disabled={sending || !draft.trim()}
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                overflow: 'hidden',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: !draft.trim() && !sending ? 0.4 : 1,
              }}
            >
              <LinearGradient
                colors={Gradients.primary}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              {sending ? (
                <ActivityIndicator size="small" color="#04130D" />
              ) : (
                <Send size={18} color="#04130D" />
              )}
            </Pressable>
          </GlassView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
