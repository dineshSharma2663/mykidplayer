import { useState } from 'react';

import { useServices } from '@/di/ContainerProvider';
import { AppButton } from '../../components/AppButton';
import { AppText } from '../../components/AppText';
import { Card } from '../../components/Card';
import { useStore } from '../../hooks/useStore';
import { useTheme } from '../../theme/ThemeProvider';
import { ParentPage } from './ParentPage';

export function SheetScreen() {
  const t = useTheme();
  const { sheets, library } = useServices();
  const { all } = useStore(library);
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const run = async (kind: 'export' | 'import') => {
    setBusy(kind);
    setMessage(null);
    try {
      if (kind === 'export') {
        const name = await sheets.exportLibrary();
        setMessage({ ok: true, text: `Downloaded ${name}` });
      } else {
        const r = await sheets.importLibrary();
        if (r) setMessage({ ok: true, text: `Done: ${r.added} new, ${r.updated} updated, ${r.unchanged} unchanged. Nothing was deleted.` });
      }
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Something went wrong.' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <ParentPage title="Video sheet">
      <Card title="Download" emoji="⬇️">
        <AppText muted>
          An Excel file with all {all.length} videos, including ones you added and a “hidden” column. You can open it in Google Sheets.
        </AppText>
        <AppButton label="Download sheet" icon="download" onPress={() => run('export')} loading={busy === 'export'} />
      </Card>
      <Card title="Import" emoji="⬆️">
        <AppText muted>
          Choose an .xlsx file with a video_id column. New videos are added and changed details are updated. Videos are never deleted.
        </AppText>
        <AppButton label="Import sheet" icon="cloud-upload" kind="soft" onPress={() => run('import')} loading={busy === 'import'} />
      </Card>
      {message ? <AppText color={message.ok ? t.colors.success : t.colors.danger}>{message.text}</AppText> : null}
    </ParentPage>
  );
}
