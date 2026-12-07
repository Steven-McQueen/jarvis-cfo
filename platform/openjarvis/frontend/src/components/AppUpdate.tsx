// Jarvis CFO: shows the installed version and offers an in-place update
// (see server/app_update.py and scripts/update.ps1).
import { useCallback, useEffect, useState } from 'react';
import { getBase } from '../lib/api';

interface UpdateInfo {
  current: string;
  latest: string;
  available: boolean;
  mode: string;
  url: string;
  error: string;
  can_apply: boolean;
}

export function AppUpdate() {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState('');

  const load = useCallback(async (refresh = false) => {
    setBusy(true);
    try {
      const r = await fetch(`${getBase()}/v1/app-update${refresh ? '?refresh=true' : ''}`);
      if (r.ok) setInfo(await r.json());
    } catch {
      /* offline: leave as is */
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const apply = async () => {
    setFailed('');
    try {
      const r = await fetch(`${getBase()}/v1/app-update/apply`, { method: 'POST' });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || 'Could not start the update');
      setStarted(true);
    } catch (e) {
      setFailed(e instanceof Error ? e.message : 'Could not start the update');
    }
  };

  if (!info) return null;
  const btn = {
    background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)',
    color: 'var(--color-text)', cursor: 'pointer',
  } as const;

  return (
    <div className="mt-3 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
      <p>Version {info.current}{info.error ? '' : info.available ? ` \u2014 version ${info.latest} is available` : ' \u2014 up to date'}</p>
      {started && <p className="mt-1">Updating. The app restarts in a minute; reload this page afterwards.</p>}
      {failed && <p className="mt-1" style={{ color: 'var(--color-error, #e5484d)' }}>{failed}</p>}
      <div className="flex gap-2 mt-2">
        <button className="px-3 py-1.5 rounded-lg font-medium" style={btn} disabled={busy} onClick={() => load(true)}>
          Check for updates
        </button>
        {info.available && !started && (
          info.can_apply ? (
            <button className="px-3 py-1.5 rounded-lg font-medium" style={{ ...btn, color: 'var(--color-accent)' }} onClick={apply}>
              Update now
            </button>
          ) : (
            <a href={info.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-accent)', alignSelf: 'center' }}>
              View release
            </a>
          )
        )}
      </div>
    </div>
  );
}
