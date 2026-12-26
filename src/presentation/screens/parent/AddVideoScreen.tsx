import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useServices } from '@/di/ContainerProvider';
import type { VideoDraft } from '@/domain/services/AddVideoService';
import { thumbnailUrl } from '@/domain/logic/youtubeUrl';
import { AppButton } from '../../components/AppButton';
import { AppText } from '../../components/AppText';
import { Card } from '../../components/Card';
import { TopicChip } from '../../components/TopicChip';
import { useStore } from '../../hooks/useStore';
import { useTheme } from '../../theme/ThemeProvider';
import { ParentPage } from './ParentPage';

const REASONS: Record<string, string> = {
  invalid: 'That doesn’t look like a YouTube video link.',
  playlist: 'Playlists can’t be added yet. Please paste a single video or Short link.',
  channel: 'Channels can’t be added yet. Please paste a single video or Short link.',
  exists: 'This video is already in the library.',
  unavailable: 'This video is private or deleted.',
  'not-embeddable': 'The owner doesn’t allow this video to play outside YouTube.',
  network: 'Couldn’t reach YouTube. Check the internet and try again.',
};

export function AddVideoScreen() {
  const t = useTheme();
  const { addVideo, library } = useServices();
  const { topics } = useStore(library);
  const [link, setLink] = useState('');
  const [draft, setDraft] = useState<VideoDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fetchDetails = async () => {
    setBusy(true);
    setError(null);
    setSaved(null);
    const r = await addVideo.prepare(link);
    setBusy(false);
    if (r.ok) setDraft(r.draft);
    else {
      setDraft(null);
      setError(REASONS[r.reason]);
    }
  };

  const save = async () => {
    if (!draft) return;
    await addVideo.save(draft);
    setSaved(draft.title);
    setDraft(null);
    setLink('');
  };

  const topicNames = Array.from(new Set([...(draft ? [draft.topic] : []), ...topics.map((x) => x.name)]));
  const input = [styles.input, { color: t.colors.text, borderColor: t.colors.border, backgroundColor: t.colors.background, fontFamily: t.fonts.regular, borderRadius: t.radius.md }];

  return (
    <ParentPage title="Add a video">
      <Card title="Paste a YouTube link" emoji="🔗">
        <AppText variant="caption" muted>
          A video (youtube.com/watch?v=…) or a Short (youtube.com/shorts/…).
        </AppText>
        <TextInput
          value={link}
          onChangeText={(v) => {
            setLink(v);
            setError(null);
          }}
          onSubmitEditing={fetchDetails}
          placeholder="https://www.youtube.com/watch?v=…"
          placeholderTextColor={t.colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          inputMode="url"
          accessibilityLabel="YouTube link"
          style={input}
        />
        <AppButton label="Get details" icon="cloud-download" onPress={fetchDetails} loading={busy} disabled={!link.trim()} />
        {error ? <AppText color={t.colors.danger}>{error}</AppText> : null}
        {saved ? <AppText color={t.colors.success}>Added “{saved}”. Children can watch it now.</AppText> : null}
      </Card>

      {draft ? (
        <Card title="Check and save" emoji="✅">
          <Image
            source={{ uri: thumbnailUrl(draft.id, 'hq') }}
            style={[draft.kind === 'short' ? styles.thumbShort : styles.thumb, { borderRadius: t.radius.md }]}
            contentFit="cover"
          />
          <AppText variant="caption" muted>
            Title
          </AppText>
          <TextInput value={draft.title} onChangeText={(title) => setDraft({ ...draft, title })} style={input} accessibilityLabel="Title" />
          <AppText muted>Channel: {draft.channel || 'unknown'}</AppText>

          <AppText variant="label">Type</AppText>
          <View style={styles.row}>
            <AppButton label="Video" icon="tv" kind={draft.kind === 'video' ? 'primary' : 'soft'} compact onPress={() => setDraft({ ...draft, kind: 'video' })} />
            <AppButton label="Short" icon="phone-portrait" kind={draft.kind === 'short' ? 'primary' : 'soft'} compact onPress={() => setDraft({ ...draft, kind: 'short' })} />
          </View>
          {draft.kindSource === 'guess' ? (
            <AppText variant="caption" muted>
              We couldn’t confirm whether this is a Short. Please check the type.
            </AppText>
          ) : null}

          <AppText variant="label">Topic</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            {topicNames.map((name) => (
              <TopicChip key={name} topic={name} selected={draft.topic === name} onPress={() => setDraft({ ...draft, topic: name })} />
            ))}
          </ScrollView>
          <AppButton label="Save to library" icon="checkmark" onPress={save} disabled={!draft.title.trim()} />
        </Card>
      ) : null}
    </ParentPage>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 2, paddingHorizontal: 14, height: 52, fontSize: 16, outlineStyle: 'none' } as object,
  thumb: { width: '100%', aspectRatio: 16 / 9 },
  thumbShort: { width: 180, aspectRatio: 9 / 16, alignSelf: 'center' },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
