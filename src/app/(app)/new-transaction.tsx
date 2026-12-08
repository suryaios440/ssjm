import { Stack } from 'expo-router';

import NewTransactionScreen from '@/features/transactions/screens/new-transaction-screen';

export default function NewTransactionRoute() {
  return <>
    <Stack.Screen options={{ gestureEnabled: false }} />
    <NewTransactionScreen />
  </>;
}
