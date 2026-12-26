import { StyleSheet, View } from 'react-native';

import { APP_CONFIG } from '@/config/app';
import { useServices } from '@/di/ContainerProvider';
import { AppButton } from '../../components/AppButton';
import { AppText } from '../../components/AppText';
import { Card } from '../../components/Card';
import { IconButton } from '../../components/IconButton';
import { confirm } from '../../components/confirm';
import { useStore } from '../../hooks/useStore';
import { useTheme } from '../../theme/ThemeProvider';
import { ParentPage } from './ParentPage';

export function ScreenTimeSettingsScreen() {
  const t = useTheme();
  const { screenTime } = useServices();
  const s = useStore(screenTime);
  const usedMin = Math.floor(s.usedSec / 60);
  const leftMin = Math.ceil(s.remainingSec / 60);
  const step = APP_CONFIG.limitStepMinutes;

  return (
    <ParentPage title="Screen time">
      <Card title="Today" emoji="📊">
        <AppText variant="title" color={s.timesUp ? t.colors.danger : t.colors.text}>
          {s.timesUp ? 'Time’s up for today' : `${leftMin} min left`}
        </AppText>
        <AppText muted>
          Watched {usedMin} min · limit {s.limitMin} min{s.bonusSec ? ` + ${Math.round(s.bonusSec / 60)} min extra` : ''}
        </AppText>
        <AppText variant="caption" muted>
          Only time a video is playing counts. It starts again at midnight on this device.
        </AppText>
      </Card>

      <Card title="Daily limit" emoji="⏰">
        <View style={styles.stepper}>
          <IconButton name="remove" label="Less time" onPress={() => void screenTime.setLimit(s.limitMin - step)} background={t.colors.surfaceAlt} />
          <View style={styles.value}>
            <AppText variant="display">{s.limitMin}</AppText>
            <AppText muted>minutes a day</AppText>
          </View>
          <IconButton name="add" label="More time" onPress={() => void screenTime.setLimit(s.limitMin + step)} background={t.colors.surfaceAlt} />
        </View>
        <View style={styles.row}>
          {[15, 30, 45, 60, 90].map((m) => (
            <AppButton key={m} label={`${m}m`} compact kind={s.limitMin === m ? 'primary' : 'soft'} onPress={() => void screenTime.setLimit(m)} />
          ))}
        </View>
      </Card>

      <Card title="Extra time today" emoji="🎁">
        <View style={styles.row}>
          {APP_CONFIG.extendOptionsMinutes.map((m) => (
            <AppButton key={m} label={`+${m} min`} kind="soft" color={t.colors.accents[3]} onPress={() => void screenTime.addBonus(m)} />
          ))}
        </View>
        <AppButton
          label="Reset today’s watch time"
          icon="refresh"
          kind="ghost"
          onPress={async () => {
            if (await confirm('Reset today?', 'Today’s watched minutes go back to zero.', 'Reset')) await screenTime.resetToday();
          }}
        />
      </Card>
    </ParentPage>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  value: { alignItems: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
