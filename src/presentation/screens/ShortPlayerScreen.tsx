import { router, useLocalSearchParams } from 'expo-router';

import { ShortsScreen } from './ShortsScreen';

/** One Short opened from a list (like a product page): the swipeable feed starts on it, with a way back. */
export function ShortPlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ShortsScreen startId={id} onBack={() => (router.canGoBack() ? router.back() : router.replace('/shorts-all'))} />;
}
