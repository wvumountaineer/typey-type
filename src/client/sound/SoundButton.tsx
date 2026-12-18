import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { sound } from './engine';

/** The Sound button of the header and the panel it opens. */
export function SoundButton() {
  const settings = useSyncExternalStore(sound.subscribe, sound.settings);
  const [open, setOpen] = useState(false);
  const panel = useId();
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    // A click elsewhere closes the panel, as Escape does.
    const onDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || button.current?.parentElement?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  return (
    <div
      className="sound"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        // Escape leaves a game; here it only closes the panel.
        event.stopPropagation();
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        aria-pressed={settings.on}
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen(!open)}
      >
        Sound: {settings.on ? 'on' : 'off'}
      </button>
      {open && (
        <div id={panel} className="sound-panel" role="group" aria-label="Sound settings">
          <button
            role="switch"
            aria-checked={settings.on}
            onClick={() => sound.update({ on: !settings.on })}
          >
            Play sounds: {settings.on ? 'on' : 'off'}
          </button>
          <Slider label="Music" value={settings.music} onChange={(music) => sound.update({ music })} />
          <Slider label="Effects" value={settings.effects} onChange={(effects) => sound.update({ effects })} />
          <p className="muted">Saved on this computer only.</p>
          <p className="muted">With headphones, keep the volume at half.</p>
        </div>
      )}
    </div>
  );
}

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label>
      <span>
        {label}: {value === 0 ? 'off' : value}
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        aria-valuetext={value === 0 ? 'off' : String(value)}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
