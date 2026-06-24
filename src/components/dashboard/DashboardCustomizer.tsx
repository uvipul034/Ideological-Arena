import { useState, useCallback } from 'react';
import { GripVertical, Eye, EyeOff, LayoutDashboard, RotateCcw, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export type WidgetId = 'chart' | 'activity' | 'bounty' | 'overlord' | 'analytics' | 'users' | 'engagement';

interface WidgetConfig {
  id: WidgetId;
  label: string;
  visible: boolean;
}

const DEFAULT_LAYOUT: WidgetConfig[] = [
  { id: 'chart', label: 'Ideological Distribution', visible: true },
  { id: 'analytics', label: 'Performance Analytics', visible: true },
  { id: 'engagement', label: 'Engagement Metrics', visible: true },
  { id: 'users', label: 'Users Table', visible: true },
  { id: 'overlord', label: 'Overlord Display', visible: true },
  { id: 'activity', label: 'Activity Log', visible: true },
  { id: 'bounty', label: 'Bounty Section', visible: true },
];

const STORAGE_KEY = 'dashboard_layout';

export function loadLayout(): WidgetConfig[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_LAYOUT;
    const parsed: WidgetConfig[] = JSON.parse(stored);
    // Merge with defaults to handle new widgets
    const merged = DEFAULT_LAYOUT.map(def => {
      const saved = parsed.find(p => p.id === def.id);
      return saved ? { ...def, visible: saved.visible } : def;
    });
    // Reorder by saved order
    const order = parsed.map(p => p.id);
    merged.sort((a, b) => {
      const ai = order.indexOf(a.id);
      const bi = order.indexOf(b.id);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
    return merged;
  } catch { return DEFAULT_LAYOUT; }
}

interface Props {
  layout: WidgetConfig[];
  onLayoutChange: (layout: WidgetConfig[]) => void;
}

export function DashboardCustomizer({ layout, onLayoutChange }: Props) {
  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState<WidgetConfig[]>(layout);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);

  const toggle = (id: WidgetId) => {
    setDraft(d => d.map(w => w.id === id ? { ...w, visible: !w.visible } : w));
  };

  const onDragStart = (id: string) => setDragging(id);
  const onDragOver = (e: React.DragEvent, id: string) => { e.preventDefault(); setDragOver(id); };
  const onDrop = (targetId: string) => {
    if (!dragging || dragging === targetId) return;
    setDraft(d => {
      const arr = [...d];
      const from = arr.findIndex(w => w.id === dragging);
      const to = arr.findIndex(w => w.id === targetId);
      const [item] = arr.splice(from, 1);
      arr.splice(to, 0, item);
      return arr;
    });
    setDragging(null);
    setDragOver(null);
  };

  const save = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    onLayoutChange(draft);
    setEditMode(false);
    toast.success('Dashboard layout saved!');
  };

  const reset = () => {
    setDraft(DEFAULT_LAYOUT);
    localStorage.removeItem(STORAGE_KEY);
    onLayoutChange(DEFAULT_LAYOUT);
    setEditMode(false);
    toast.success('Layout reset to default');
  };

  const cancel = () => {
    setDraft(layout);
    setEditMode(false);
  };

  return (
    <div>
      {!editMode ? (
        <Button
          variant="outline"
          size="sm"
          onClick={() => { setDraft([...layout]); setEditMode(true); }}
          className="h-7 text-xs gap-1.5"
        >
          <LayoutDashboard className="h-3.5 w-3.5" />
          Customize
        </Button>
      ) : (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-xl shadow-xl w-full max-w-xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <LayoutDashboard className="h-4 w-4 text-primary" />
                Customize Layout
              </h3>
              <button onClick={cancel} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>
            <p className="text-xs text-muted-foreground">Drag to reorder · Toggle to show/hide</p>

            <div className="space-y-1.5">
              {draft.map(widget => (
                <div
                  key={widget.id}
                  draggable
                  onDragStart={() => onDragStart(widget.id)}
                  onDragOver={e => onDragOver(e, widget.id)}
                  onDrop={() => onDrop(widget.id)}
                  onDragEnd={() => { setDragging(null); setDragOver(null); }}
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md border transition-all cursor-grab active:cursor-grabbing ${
                    dragOver === widget.id ? 'border-primary bg-primary/10' :
                    dragging === widget.id ? 'opacity-50 scale-[0.98] border-border bg-muted/50' :
                    'border-border bg-muted/20 hover:bg-muted/40'
                  }`}
                >
                  <GripVertical className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className={`text-xs flex-1 ${!widget.visible ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                    {widget.label}
                  </span>
                  <button onClick={() => toggle(widget.id)} className="shrink-0 text-muted-foreground hover:text-foreground transition-colors">
                    {widget.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <Button size="sm" onClick={save} className="flex-1 h-8 text-xs">
                <Save className="h-3 w-3 mr-1.5" /> Save
              </Button>
              <Button size="sm" variant="outline" onClick={reset} className="h-8 text-xs px-2.5">
                <RotateCcw className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export { DEFAULT_LAYOUT };
export type { WidgetConfig };
