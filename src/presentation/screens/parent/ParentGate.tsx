import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { APP_CONFIG } from '@/config/app';
import { useServices } from '@/di/ContainerProvider';
import { AppButton } from '../../components/AppButton';
import { confirm } from '../../components/confirm';
import { IconButton } from '../../components/IconButton';
import { PinPad } from '../../components/PinPad';
import { ScreenBackground } from '../../components/ScreenBackground';
import { useStore } from '../../hooks/useStore';
import { ChangePinForm } from './ChangePinForm';

/** Shows the PIN pad until the parent unlocks; asks for a new PIN while the default is in use. Locks on leave. */
export function ParentGate({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { parentAuth } = useServices();
  const { unlocked, mustChangePin } = useStore(parentAuth);
  const [resetNote, setResetNote] = useState(false);

  useEffect(() => () => parentAuth.lock(), [parentAuth]);

  const submit = useCallback((pin: string) => parentAuth.unlock(pin), [parentAuth]);

  const forgot = async () => {
    const ok = await confirm('Forgot PIN?', `The PIN will go back to ${APP_CONFIG.defaultPin}. You will then choose a new one.`, 'Reset PIN');
    if (!ok) return;
    await parentAuth.resetToDefault();
    setResetNote(true);
  };

  if (unlocked && !mustChangePin) return <>{children}</>;

  return (
    <ScreenBackground>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 40, flexGrow: 1, justifyContent: 'center' }}>
        <View style={[styles.close, { top: insets.top + 8 }]}>
          <IconButton name="close" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </View>
        {unlocked && mustChangePin ? (
          <ChangePinForm title="Set your own PIN" />
        ) : (
          <PinPad
            title="Grown-ups only"
            subtitle={resetNote ? `PIN reset. Enter ${APP_CONFIG.defaultPin}, then choose a new one.` : 'Enter the parent PIN'}
            onSubmit={submit}
            lockedSeconds={parentAuth.secondsLocked()}
            footer={<AppButton label="Forgot PIN?" kind="ghost" compact onPress={forgot} />}
          />
        )}
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({ close: { position: 'absolute', left: 16, zIndex: 1 } });
