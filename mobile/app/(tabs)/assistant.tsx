import { router, useFocusEffect } from 'expo-router';
import { FileText, MessageSquarePlus, Send, Sparkles } from 'lucide-react-native';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { api, ApiError, type AiConversation, type AiMessage } from '../../services/api';

const STARTERS = [
  'Which of my documents expire soon?',
  'What is my passport reference number?',
  'Summarize my insurance or financial records.',
];

export default function AssistantScreen() {
  const { palette } = useAppTheme();
  const listRef = useRef<FlatList<AiMessage>>(null);

  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]" edges={['top']}>
      <View className="flex-row items-center justify-between px-5 pt-3 pb-2">
        <AppText variant="title" className="text-2xl">
          AI Assistant
        </AppText>
        <Pressable
          onPress={startNewThread}
          className="flex-row items-center gap-1.5 rounded-full bg-[#E9F7EF] dark:bg-[#163426] px-3 py-1.5"
        >
          <MessageSquarePlus size={15} color={Colors.primary} />
          <AppText variant="caption" className="text-[#16A36A] font-semibold">
            New chat
          </AppText>
        </Pressable>
      </View>

      {conversations.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="px-5 gap-2 pb-2"
          className="max-h-11"
        >
          {conversations.slice(0, 8).map((conv) => {
            const active = conv.id === activeConversationId;
            return (
              <Pressable
                key={conv.id}
                onPress={() => void openConversation(conv.id)}
                className={`rounded-full px-3 py-1.5 max-w-[180px] ${
                  active
                    ? 'bg-[#16A36A]'
                    : 'border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520]'
                }`}
              >
                <AppText
                  variant="caption"
                  numberOfLines={1}
                  className={active ? 'text-white font-semibold' : ''}
                >
                  {conv.title}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <View className="flex-1 px-5">
          {messages.length === 0 ? (
            <ScrollView contentContainerClassName="pt-4 gap-3">
              <EmptyState
                icon={<Sparkles size={26} color={Colors.primary} />}
                title="Ask your document vault"
                description="Answers are strictly grounded in your uploaded documents and cite the source files."
              />
              {STARTERS.map((prompt) => (
                <Card key={prompt} onPress={() => void sendMessage(prompt)} className="p-3.5">
                  <AppText variant="label" className="text-[#16A36A]">
                    {prompt}
                  </AppText>
                </Card>
              ))}
            </ScrollView>
          ) : (
            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingVertical: 12, gap: 10 }}
              renderItem={({ item }) => {
                const isUser = item.role === 'user';
                return (
                  <View className={`max-w-[88%] ${isUser ? 'self-end' : 'self-start'}`}>
                    <View
                      className={`rounded-2xl px-4 py-3 ${
                        isUser
                          ? 'bg-[#16A36A]'
                          : 'border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520]'
                      }`}
                    >
                      <AppText
                        variant="body"
                        className={isUser ? 'text-white' : ''}
                      >
                        {item.content}
                      </AppText>
                    </View>
                    {!isUser && item.documentReferences.length > 0 ? (
                      <View className="mt-1.5 flex-row flex-wrap gap-1.5">
                        {item.documentReferences.map((docId, idx) => (
                          <Pressable
                            key={docId}
                            onPress={() => router.push(`/documents/${docId}`)}
                            className="flex-row items-center gap-1 rounded-full bg-[#E9F7EF] dark:bg-[#163426] px-2.5 py-1"
                          >
                            <FileText size={12} color={Colors.primary} />
                            <AppText variant="caption" className="text-[#16A36A] font-semibold">
                              Source {idx + 1}
                            </AppText>
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              }}
            />
          )}
        </View>

        {error ? (
          <View className="mx-5 mb-2 rounded-xl border border-[#FCA5A5] dark:border-[#991B1B] bg-[#FEE2E2] dark:bg-[#451A1A] p-2.5">
            <AppText variant="caption" className="text-[#DC2626] dark:text-[#FCA5A5]">
              {error}
            </AppText>
          </View>
        ) : null}

        <View className="flex-row items-center gap-2 border-t border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520] px-4 py-3">
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => void sendMessage()}
            placeholder="Ask about dates, numbers, or summaries..."
            placeholderTextColor={palette.textMuted}
            returnKeyType="send"
            className="flex-1 rounded-2xl bg-[#F8FAFC] dark:bg-[#101714] px-4 py-2.5 text-base text-[#17221D] dark:text-[#F1F5F3]"
          />
          <Pressable
            onPress={() => void sendMessage()}
            disabled={sending || !draft.trim()}
            className="h-11 w-11 items-center justify-center rounded-2xl bg-[#16A36A]"
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Send size={18} color="#FFFFFF" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
