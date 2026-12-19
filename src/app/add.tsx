import { useLocalSearchParams } from 'expo-router';

import { AddPayment } from '@/screens/add-payment';

/** /add for a new payment, /add?id=12 to edit one, /add?client=Name to preset the client. */
export default function AddRoute() {
  const { id, client } = useLocalSearchParams<{ id?: string; client?: string }>();
  return <AddPayment editId={id ? Number(id) : undefined} presetClient={client} />;
}
