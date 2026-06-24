import { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, Accessibility, RotateCcw } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Button } from '@/components/ui/button';

interface A11ySettings {
  fontSize: 'sm' | 'md' | 'lg';
  highContrast: boolean;
  keyboardHints: boolean;
  reduceMotion: boolean;
}

const DEFAULT: A11ySettings = { fontSize: 'md', highContrast: false, keyboardHints: false, reduceMotion: false };
const STORAGE_KEY = 'accessibility_settings';
const SIZE_MAP = { sm: '14px', md: '16px', lg: '18px' };

function applySettings(s: A11ySettings) {
  document.documentElement.style.fontSize = SIZE_MAP[s.fontSize];
  document.body.classList.toggle('high-contrast', s.highContrast);
  document.body.classList.toggle('keyboard-hints', s.keyboardHints);
  document.body.classList.toggle('reduce-motion', s.reduceMotion);
}

export function loadA11ySettings(): A11ySettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? { ...DEFAULT, ...JSON.parse(stored) } : DEFAULT;
  } catch { return DEFAULT; }
}

export function AccessibilityControls() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<A11ySettings>(() => loadA11ySettings());

  useEffect(() => {
    applySettings(settings);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  const update = (patch: Partial<A11ySettings>) => {
    setSettings(s => ({ ...s, ...patch }));
  };

  const reset = () => setSettings(DEFAULT);

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-3 py-2.5 bg-card hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Accessibility className="h-3.5 w-3.5 text-purple-400" />
          <span className="text-sm font-medium">Accessibility</span>
        </div>
        {open ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
      </button>

      {open && (
        <div className="px-3 pb-3 pt-2 space-y-4 bg-card border-t border-border">
          {/* Text Size */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Text Size</p>
            <RadioGroup
              value={settings.fontSize}
              onValueChange={v => update({ fontSize: v as A11ySettings['fontSize'] })}
              className="flex gap-3"
            >
              {([['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] as const).map(([val, label]) => (
                <div key={val} className="flex items-center gap-1.5">
                  <RadioGroupItem value={val} id={`fs-${val}`} className="h-3 w-3" />
                  <Label htmlFor={`fs-${val}`} className="text-xs cursor-pointer">{label}</Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Toggles */}
          <div className="space-y-3">
            {([
              { key: 'highContrast', label: 'High Contrast Mode', desc: 'Increases color contrast for readability' },
              { key: 'keyboardHints', label: 'Keyboard Navigation', desc: 'Show focus outlines and shortcut hints' },
              { key: 'reduceMotion', label: 'Reduce Motion', desc: 'Disable animations and transitions' },
            ] as const).map(({ key, label, desc }) => (
              <div key={key} className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium">{label}</p>
                  <p className="text-[10px] text-muted-foreground">{desc}</p>
                </div>
                <Switch
                  checked={settings[key]}
                  onCheckedChange={v => update({ [key]: v })}
                  className="shrink-0 scale-75"
                />
              </div>
            ))}
          </div>

          <Button variant="outline" size="sm" onClick={reset} className="h-7 text-xs w-full">
            <RotateCcw className="h-3 w-3 mr-1.5" />
            Reset to defaults
          </Button>
        </div>
      )}
    </div>
  );
}
