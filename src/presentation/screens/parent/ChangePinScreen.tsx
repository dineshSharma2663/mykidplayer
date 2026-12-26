import { router } from 'expo-router';

import { ChangePinForm } from './ChangePinForm';
import { ParentPage } from './ParentPage';

export function ChangePinScreen() {
  return (
    <ParentPage title="Change PIN">
      <ChangePinForm title="New PIN" onDone={() => router.replace('/parent')} />
    </ParentPage>
  );
}
