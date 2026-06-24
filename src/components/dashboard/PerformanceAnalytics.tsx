import { useState, useMemo } from 'react';
import { AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RefreshCw, Activity } from 'lucide-react';

type Range = '24h' | '7d' | '30d';

function generateData(range: Range) {
  const seed = (n: number) => Math.sin(n * 12.9898 + 78.233) * 43758.5453 % 1;
  const points = range === '24h' ? 24 : range === '7d' ? 7 : 30;
  const label = (i: number) => {
    if (range === '24h') return `${String(i).padStart(2, '0')}:00`;
    if (range === '7d') return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i % 7];
    return `Day ${i + 1}`;
  };
  return Array.from({ length: points }, (_, i) => ({
    time: label(i),
    avg: Math.max(30, Math.round(80 + seed(i) * 120)),
    min: Math.max(15, Math.round(35 + seed(i + 1) * 40)),
    max: Math.max(100, Math.round(160 + seed(i + 2) * 200)),
    uptime: Math.round(99.2 + seed(i + 3) * 0.8 * 10) / 10,
  }));
}

function UptimeDot({ value }: { value: number }) {
  const color = value >= 99 ? 'bg-green-500' : value >= 95 ? 'bg-yellow-500' : 'bg-red-500';
  const label = value >= 99 ? 'Operational' : value >= 95 ? 'Degraded' : 'Outage';
  const textColor = value >= 99 ? 'text-green-400' : value >= 95 ? 'text-yellow-400' : 'text-red-400';
  return (
    <div className="flex items-center gap-2">
      <span className={`inline-block h-2 w-2 rounded-full ${color} animate-pulse`} />
      <span className={`text-sm font-mono font-bold ${textColor}`}>{value.toFixed(1)}%</span>
      <span className={`text-xs ${textColor}`}>{label}</span>
    </div>
  );
}

export function PerformanceAnalytics() {
  const [range, setRange] = useState<Range>('24h');
  const [refreshKey, setRefreshKey] = useState(0);
  const [spinning, setSpinning] = useState(false);

  const data = useMemo(() => generateData(range), [range, refreshKey]);
  const avgLatency = Math.round(data.reduce((s, d) => s + d.avg, 0) / data.length);
  const avgUptime = (data.reduce((s, d) => s + d.uptime, 0) / data.length).toFixed(2);

  const refresh = () => {
    setSpinning(true);
    setTimeout(() => { setRefreshKey(k => k + 1); setSpinning(false); }, 600);
  };

  return (
    <Card className="shadow-glow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Performance Analytics</CardTitle>
            <Badge className="text-[10px] px-1.5 py-0 bg-green-500/15 text-green-400 border-green-500/30">Live</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Select value={range} onValueChange={v => setRange(v as Range)}>
              <SelectTrigger className="h-7 text-xs w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">Last 24h</SelectItem>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="ghost" size="sm" onClick={refresh} className="h-7 w-7 p-0">
              <RefreshCw className={`h-3.5 w-3.5 ${spinning ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
        {/* Quick stats row */}
        <div className="flex flex-wrap gap-4 pt-2">
          <div>
            <p className="text-xs text-muted-foreground">Avg Latency</p>
            <p className="text-xl font-mono font-bold text-primary">{avgLatency}<span className="text-xs font-normal text-muted-foreground ml-1">ms</span></p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Avg Uptime</p>
            <UptimeDot value={parseFloat(avgUptime)} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Peak Latency</p>
            <p className="text-xl font-mono font-bold text-orange-400">
              {Math.max(...data.map(d => d.max))}<span className="text-xs font-normal text-muted-foreground ml-1">ms</span>
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* API Latency Area Chart */}
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">API Latency (ms)</p>
          <div className="w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height={140}>
              <AreaChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradMax" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradAvg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '6px', fontSize: '11px' }}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Area type="monotone" dataKey="max" stroke="hsl(var(--destructive))" fill="url(#gradMax)" strokeWidth={1.5} name="Max" dot={false} />
                <Area type="monotone" dataKey="avg" stroke="hsl(var(--primary))" fill="url(#gradAvg)" strokeWidth={2} name="Avg" dot={false} />
                <Area type="monotone" dataKey="min" stroke="hsl(var(--accent))" fill="none" strokeWidth={1.5} strokeDasharray="4 2" name="Min" dot={false} />
                <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Uptime Line Chart */}
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">Uptime (%)</p>
          <div className="w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height={90}>
              <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                <YAxis domain={[98, 100]} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '6px', fontSize: '11px' }}
                />
                <Line type="monotone" dataKey="uptime" stroke="hsl(var(--accent))" strokeWidth={2} dot={false} name="Uptime %" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
