import { useLocalSearchParams } from 'expo-router';

import { LadderView } from '@/screens/ladder-view';

export default function LadderRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LadderView id={Number(id)} />;
}
