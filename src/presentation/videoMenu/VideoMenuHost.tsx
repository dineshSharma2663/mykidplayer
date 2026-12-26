import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useServices } from '@/di/ContainerProvider';
import type { Video } from '@/domain/entities/Video';
import { shortUrl, thumbnailUrl, watchUrl } from '@/domain/logic/youtubeUrl';
import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { PinPad } from '../components/PinPad';
import { useStore } from '../hooks/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { videoMenu } from './videoMenu';

const youTubeLink = (v: Video) => (v.kind === 'short' ? shortUrl(v.id) : watchUrl(v.id));

type Step = 'menu' | 'pin' | 'link';

/**
 * The "⋮" menu for any video or Short, mounted once at the root.
 * Hiding asks for the parent PIN (hiding is a parent control); copying the link does not.
 */
export function VideoMenuHost() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { library, parentAuth } = useServices();
  const { video } = useStore(videoMenu);
  const [step, setStep] = useState<Step>('menu');
  const [copied, setCopied] = useState<boolean | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // A newly opened menu always starts on the two buttons.
  const [shownId, setShownId] = useState<string | null>(null);
  const id = video?.id ?? null;
  if (shownId !== id) {
    setShownId(id);
    setStep('menu');
    setCopied(null);
  }

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const copyLink = async (v: Video) => {
    setStep('link');
    try {
      setCopied(await Clipboard.setStringAsync(youTubeLink(v)));
    } catch {
      setCopied(false);
    }
  };

  const hide = async (v: Video) => {
    await library.setHidden(v.id, true);
    videoMenu.close();
    setToast('Hidden. A grown-up can unhide it in the Parent Zone.');
    // Hidden while watching it: leave its page.
    if (pathname === `/watch/${v.id}`) {
      if (router.canGoBack()) router.back();
      else router.replace('/');
    }
  };

  return (
    <>
      <Modal visible={!!video} transparent animationType="fade" onRequestClose={videoMenu.close}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={videoMenu.close} accessibilityLabel="Close menu" />
          {video ? (
            <View
              style={[
                styles.sheet,
                {
                  backgroundColor: t.colors.surface,
                  borderRadius: t.radius.lg,
                  paddingBottom: insets.bottom + 16,
                  shadowColor: t.colors.shadow,
                },
              ]}
            >
              <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
                <View style={styles.head}>
                  <Image
                    source={{ uri: thumbnailUrl(video.id, 'mq') }}
                    style={[video.kind === 'short' ? styles.thumbShort : styles.thumb, { borderRadius: t.radius.sm }]}
                    contentFit="cover"
                  />
                  <AppText variant="label" numberOfLines={3} style={styles.flex}>
                    {video.title}
                  </AppText>
                </View>

                {step === 'menu' ? (
                  <View style={styles.items}>
                    <MenuItem
                      icon="eye-off-outline"
                      label={`Hide this ${video.kind === 'short' ? 'Short' : 'video'}`}
                      hint="Needs the parent PIN"
                      onPress={() => setStep('pin')}
                    />
                    <MenuItem icon="link-outline" label="Copy YouTube link" onPress={() => copyLink(video)} />
                  </View>
                ) : step === 'pin' ? (
                  <PinPad
                    title="Grown-ups only"
                    subtitle="Enter the parent PIN to hide this"
                    lockedSeconds={parentAuth.secondsLocked()}
                    onSubmit={async (pin) => {
                      const r = await parentAuth.verify(pin);
                      if (r === 'ok') await hide(video);
                      return r;
                    }}
                    footer={<AppButton label="Back" kind="ghost" compact onPress={() => setStep('menu')} />}
                  />
                ) : (
                  <View style={styles.items}>
                    <AppText variant="label" color={copied === false ? t.colors.danger : t.colors.success}>
                      {copied === null ? 'Copying…' : copied ? '✓ Link copied' : 'Could not copy. Press and hold the link to copy it.'}
                    </AppText>
                    <View style={[styles.linkBox, { backgroundColor: t.colors.surfaceAlt, borderRadius: t.radius.md }]}>
                      <AppText selectable>{youTubeLink(video)}</AppText>
                    </View>
                    <View style={styles.row}>
                      <AppButton label="Copy again" icon="copy-outline" kind="soft" compact onPress={() => copyLink(video)} />
                      <AppButton label="Done" compact onPress={videoMenu.close} />
                    </View>
                  </View>
                )}

                {step === 'menu' ? <AppButton label="Cancel" kind="ghost" onPress={videoMenu.close} /> : null}
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>

      {toast ? (
        <View pointerEvents="none" style={[styles.toastWrap, { bottom: insets.bottom + 90 }]}>
          <View style={[styles.toast, { backgroundColor: t.colors.text, borderRadius: t.radius.pill }]}>
            <AppText variant="label" color={t.colors.background} center>
              {toast}
            </AppText>
          </View>
        </View>
      ) : null}
    </>
  );
}

function MenuItem({
  icon,
  label,
  hint,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint?: string;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.item, { backgroundColor: pressed ? t.colors.surfaceAlt : 'transparent', borderRadius: t.radius.md }]}
    >
      <Ionicons name={icon} size={24} color={t.colors.primary} />
      <View style={styles.flex}>
        <AppText variant="label">{label}</AppText>
        {hint ? (
          <AppText variant="caption" muted>
            {hint}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    shadowOpacity: 1,
    shadowRadius: 20,
  },
  sheetBody: { padding: 16, gap: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 96, aspectRatio: 16 / 9 },
  thumbShort: { width: 44, aspectRatio: 9 / 16 },
  flex: { flex: 1 },
  items: { gap: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 12, minHeight: 56 },
  linkBox: { padding: 12 },
  row: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end' },
  toastWrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { paddingHorizontal: 18, paddingVertical: 10, maxWidth: 480 },
});
