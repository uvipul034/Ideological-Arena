import { useState } from 'react';
import { ChevronDown, ChevronUp, Filter, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

export interface FilterState {
  quadrants: string[];
  role: string;
  status: string;
  dateRange: string;
}

const DEFAULT_FILTERS: FilterState = {
  quadrants: [],
  role: 'all',
  status: 'all',
  dateRange: 'all',
};

interface Props {
  onApply: (filters: FilterState) => void;
}

const QUADRANT_OPTIONS = [
  { value: 'DDS', label: 'DDS', color: 'text-green-500' },
  { value: 'PNS', label: 'PNS', color: 'text-blue-500' },
  { value: 'CML', label: 'CML', color: 'text-orange-500' },
  { value: 'MV', label: 'MV', color: 'text-red-500' },
];

function countActive(f: FilterState) {
  let n = 0;
  if (f.quadrants.length > 0) n++;
  if (f.role !== 'all') n++;
  if (f.status !== 'all') n++;
  if (f.dateRange !== 'all') n++;
  return n;
}

export function AdvancedFilters({ onApply }: Props) {
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [applied, setApplied] = useState<FilterState>(DEFAULT_FILTERS);
  const activeCount = countActive(applied);

  const toggleQuadrant = (q: string) => {
    setFilters(f => ({
      ...f,
      quadrants: f.quadrants.includes(q) ? f.quadrants.filter(x => x !== q) : [...f.quadrants, q],
    }));
  };

  const apply = () => {
    setApplied({ ...filters });
    onApply({ ...filters });
  };

  const reset = () => {
    setFilters(DEFAULT_FILTERS);
    setApplied(DEFAULT_FILTERS);
    onApply(DEFAULT_FILTERS);
  };

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-3 py-2.5 bg-card hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-primary" />
          <span className="text-sm font-medium">Filters</span>
          {activeCount > 0 && (
            <Badge className="h-4 text-[10px] px-1.5 py-0 bg-primary text-primary-foreground">{activeCount}</Badge>
          )}
        </div>
        {open ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
      </button>

      {open && (
        <div className="px-3 pb-3 pt-2 space-y-4 bg-card border-t border-border">
          {/* Quadrant */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Quadrant</p>
            <div className="grid grid-cols-2 gap-1.5">
              {QUADRANT_OPTIONS.map(q => (
                <div key={q.value} className="flex items-center gap-2">
                  <Checkbox
                    id={`q-${q.value}`}
                    checked={filters.quadrants.includes(q.value)}
                    onCheckedChange={() => toggleQuadrant(q.value)}
                    className="h-3.5 w-3.5"
                  />
                  <Label htmlFor={`q-${q.value}`} className={`text-xs cursor-pointer font-medium ${q.color}`}>{q.label}</Label>
                </div>
              ))}
            </div>
          </div>

          {/* Role */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Role</p>
            <Select value={filters.role} onValueChange={v => setFilters(f => ({ ...f, role: v }))}>
              <SelectTrigger className="h-7 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="user">User</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Status */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</p>
            <RadioGroup value={filters.status} onValueChange={v => setFilters(f => ({ ...f, status: v }))} className="grid grid-cols-2 gap-1">
              {['all', 'online', 'offline', 'pending'].map(s => (
                <div key={s} className="flex items-center gap-1.5">
                  <RadioGroupItem value={s} id={`s-${s}`} className="h-3 w-3" />
                  <Label htmlFor={`s-${s}`} className="text-xs capitalize cursor-pointer">{s}</Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Date range */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Joined</p>
            <Select value={filters.dateRange} onValueChange={v => setFilters(f => ({ ...f, dateRange: v }))}>
              <SelectTrigger className="h-7 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <Button size="sm" onClick={apply} className="flex-1 h-7 text-xs">Apply</Button>
            <Button size="sm" variant="outline" onClick={reset} className="h-7 text-xs px-2">
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
