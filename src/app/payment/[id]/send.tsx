import { useLocalSearchParams } from 'expo-router';

import { SendReminder } from '@/screens/send-reminder';

export default function SendRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SendReminder id={Number(id)} />;
}
