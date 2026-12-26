import { useCallback, useState } from 'react';

import { APP_CONFIG } from '@/config/app';
import { useServices } from '@/di/ContainerProvider';
import { PinPad, type PinOutcome } from '../../components/PinPad';

/** Enter the new PIN twice. The default PIN is not accepted as a new PIN. */
export function ChangePinForm({ title, onDone }: { title: string; onDone?: () => void }) {
  const { parentAuth } = useServices();
  const [first, setFirst] = useState<string | null>(null);
  const [note, setNote] = useState<string | undefined>(undefined);

  const submit = useCallback(
    async (pin: string): Promise<PinOutcome> => {
      if (first == null) {
        if (pin === APP_CONFIG.defaultPin) {
          setNote(`Please choose a PIN other than ${APP_CONFIG.defaultPin}.`);
          return 'wrong';
        }
        setFirst(pin);
        setNote(undefined);
        return 'ok';
      }
      if (pin !== first) {
        setFirst(null);
        setNote('The two PINs did not match. Start again.');
        return 'wrong';
      }
      await parentAuth.changePin(pin);
      onDone?.();
      return 'ok';
    },
    [first, parentAuth, onDone],
  );

  return (
    <PinPad
      key={first == null ? 'first' : 'second'}
      title={first == null ? title : 'Type it once more'}
      subtitle={note ?? (first == null ? `Choose a new ${APP_CONFIG.pinLength}-digit PIN` : 'To make sure it is right')}
      onSubmit={submit}
    />
  );
}
