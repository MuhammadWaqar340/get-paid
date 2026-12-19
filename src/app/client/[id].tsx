import { useLocalSearchParams } from 'expo-router';

import { ClientProfile } from '@/screens/client-profile';

export default function ClientRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ClientProfile id={Number(id)} />;
}
