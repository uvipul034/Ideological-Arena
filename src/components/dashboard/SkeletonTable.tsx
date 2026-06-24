import { useState, useEffect } from 'react';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { profilesApi } from '@/db/api';
import type { Profile } from '@/types';
import type { FilterState } from './AdvancedFilters';

interface Props {
  filters?: FilterState;
}

type SortKey = 'username' | 'role' | 'created_at';
type SortDir = 'asc' | 'desc';

const PAGE_SIZE = 10;

function applyFilters(profiles: Profile[], filters?: FilterState): Profile[] {
  if (!filters) return profiles;
  let list = [...profiles];
  if (filters.quadrants.length > 0) {
    // We don't have quadrant on profile directly; just pass through (would need join)
  }
  if (filters.role !== 'all') list = list.filter(p => p.role === filters.role);
  if (filters.status === 'online') list = list.filter(p => p.is_online);
  if (filters.status === 'offline') list = list.filter(p => !p.is_online);
  if (filters.dateRange === 'today') {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    list = list.filter(p => new Date(p.created_at) >= today);
  } else if (filters.dateRange === '7d') {
    const d = new Date(Date.now() - 7 * 86400000);
    list = list.filter(p => new Date(p.created_at) >= d);
  } else if (filters.dateRange === '30d') {
    const d = new Date(Date.now() - 30 * 86400000);
    list = list.filter(p => new Date(p.created_at) >= d);
  }
  return list;
}

const BADGE_MAP: Record<string, string> = {
  DDS: 'bg-green-500/15 text-green-400',
  PNS: 'bg-blue-500/15 text-blue-400',
  CML: 'bg-orange-500/15 text-orange-400',
  MV: 'bg-red-500/15 text-red-400',
};

export function SkeletonTable({ filters }: Props) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [page, setPage] = useState(0);

  useEffect(() => {
    setLoading(true);
    profilesApi.getAll().then(data => {
      setProfiles(data);
    }).finally(() => setLoading(false));
  }, []);

  // re-apply on filter change
  useEffect(() => { setPage(0); }, [filters]);

  const sorted = [...applyFilters(profiles, filters)].sort((a, b) => {
    const va = a[sortKey] ?? '';
    const vb = b[sortKey] ?? '';
    const cmp = String(va).localeCompare(String(vb));
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const paged = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
    setPage(0);
  };

  const SortIcon = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return <ChevronUp className="h-3 w-3 opacity-30" />;
    return sortDir === 'asc'
      ? <ChevronUp className="h-3 w-3 text-primary" />
      : <ChevronDown className="h-3 w-3 text-primary" />;
  };

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto w-full rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>
                <button onClick={() => toggleSort('username')} className="flex items-center gap-1 text-xs font-semibold hover:text-foreground">
                  Username <SortIcon k="username" />
                </button>
              </TableHead>
              <TableHead className="text-xs font-semibold">Quadrant</TableHead>
              <TableHead>
                <button onClick={() => toggleSort('role')} className="flex items-center gap-1 text-xs font-semibold hover:text-foreground">
                  Role <SortIcon k="role" />
                </button>
              </TableHead>
              <TableHead className="text-xs font-semibold">Status</TableHead>
              <TableHead>
                <button onClick={() => toggleSort('created_at')} className="flex items-center gap-1 text-xs font-semibold hover:text-foreground">
                  Joined <SortIcon k="created_at" />
                </button>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading
              ? Array.from({ length: PAGE_SIZE }).map((_, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  {[140, 60, 70, 55, 90].map((w, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 bg-muted rounded" style={{ width: w }} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
              : paged.length === 0
                ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                      No users match current filters
                    </TableCell>
                  </TableRow>
                )
                : paged.map(p => (
                  <TableRow key={p.id} className="hover:bg-muted/30">
                    <TableCell className="text-sm font-medium">{p.username}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[10px] px-1.5 ${BADGE_MAP['DDS']}`}>
                        —
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-[10px] px-1.5 ${p.role === 'admin' ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'}`}
                      >
                        {p.role === 'admin' ? 'Admin' : 'User'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center gap-1 text-[11px] ${p.is_online ? 'text-green-400' : 'text-muted-foreground'}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${p.is_online ? 'bg-green-500' : 'bg-muted-foreground'}`} />
                        {p.is_online ? 'Online' : 'Offline'}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(p.created_at).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))
            }
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between px-1">
          <p className="text-xs text-muted-foreground">
            {sorted.length} user{sorted.length !== 1 ? 's' : ''} · Page {page + 1} of {totalPages}
          </p>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-6 w-6 p-0" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="h-3 w-3" />
            </Button>
            <Button variant="outline" size="sm" className="h-6 w-6 p-0" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>
              <ChevronRight className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
