import { router, useLocalSearchParams } from 'expo-router';

import { ShortsScreen } from './ShortsScreen';

/** One Short opened from a list (like a product page): the swipeable feed starts on it, with a way back. */
export function ShortPlayerScreen() {
  const { id, topic } = useLocalSearchParams<{ id: string; topic?: string }>();
  return (
    <ShortsScreen
      startId={id}
      topic={topic || undefined}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/shorts-all'))}
    />
  );
}
