import { useEffect, useRef } from 'react';
import {
  Chart as ChartJS,
  BubbleController,
  PointElement,
  LinearScale,
  Tooltip,
  Legend
} from 'chart.js';
import { Bubble } from 'react-chartjs-2';
import type { ClassificationData } from '@/types';
import { QUADRANT_INFO } from '@/lib/constants/quadrants';

ChartJS.register(BubbleController, PointElement, LinearScale, Tooltip, Legend);

interface ClassificationChartProps {
  data: ClassificationData[];
}

export function ClassificationChart({ data }: ClassificationChartProps) {
  const chartRef = useRef<any>(null);

  const isDark = () => document.documentElement.classList.contains('dark');
  const gridColor   = () => isDark() ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)';
  const borderColor = () => isDark() ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.18)';
  const legendColor = () => isDark() ? 'hsl(210,40%,92%)' : 'hsl(210,15%,20%)';

  const chartData = {
    datasets: [
      {
        label: 'Deep Dank Scholar',
        data: [{ x: -50, y: 50, r: Math.max(6, (data.find(d => d.quadrant === 'DDS')?.count || 0) * 2) }],
        backgroundColor: 'rgba(76, 175, 80, 0.55)',
        borderColor: QUADRANT_INFO.DDS.color,
        borderWidth: 2
      },
      {
        label: 'Pure Normie Strategist',
        data: [{ x: 50, y: 50, r: Math.max(6, (data.find(d => d.quadrant === 'PNS')?.count || 0) * 2) }],
        backgroundColor: 'rgba(33, 150, 243, 0.55)',
        borderColor: QUADRANT_INFO.PNS.color,
        borderWidth: 2
      },
      {
        label: 'Casual Memelord',
        data: [{ x: -50, y: -50, r: Math.max(6, (data.find(d => d.quadrant === 'CML')?.count || 0) * 2) }],
        backgroundColor: 'rgba(255, 152, 0, 0.55)',
        borderColor: QUADRANT_INFO.CML.color,
        borderWidth: 2
      },
      {
        label: 'Mainstream Voter',
        data: [{ x: 50, y: -50, r: Math.max(6, (data.find(d => d.quadrant === 'MV')?.count || 0) * 2) }],
        backgroundColor: 'rgba(244, 67, 54, 0.55)',
        borderColor: QUADRANT_INFO.MV.color,
        borderWidth: 2
      }
    ]
  };

  const buildOptions = () => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'bottom' as const,
        labels: {
          color: legendColor(),
          font: { size: 12 },
          padding: 15,
          usePointStyle: true,
          pointStyle: 'circle' as const,
          // pointStyleWidth must equal the rendered box height (= font.size * 1.2 ≈ 14.4px).
          // Setting it to 12 gives a square aspect ratio → perfect circle.
          pointStyleWidth: 12,
          boxHeight: 12,
        }
      },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            const label = context.dataset.label || '';
            const count = Math.max(0, Math.round((context.raw.r - 6) / 2));
            return `${label}: ${count} users`;
          }
        }
      }
    },
    scales: {
      x: {
        min: -100,
        max: 100,
        grid: { color: gridColor(), lineWidth: 1 },
        ticks: { display: false },
        border: { color: borderColor() }
      },
      y: {
        min: -100,
        max: 100,
        grid: { color: gridColor(), lineWidth: 1 },
        ticks: { display: false },
        border: { color: borderColor() }
      }
    }
  });

  // Update chart colors when theme class changes
  useEffect(() => {
    const observer = new MutationObserver(() => {
      const chart = chartRef.current;
      if (!chart) return;
      chart.options.plugins.legend.labels.color = legendColor();
      chart.options.scales.x.grid.color = gridColor();
      chart.options.scales.x.border.color = borderColor();
      chart.options.scales.y.grid.color = gridColor();
      chart.options.scales.y.border.color = borderColor();
      chart.update('none');
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    chartRef.current?.update();
  }, [data]);

  return (
    <div className="w-full h-full flex items-center justify-center p-4">
      <div className="w-full" style={{ aspectRatio: '1/1', maxWidth: '420px', margin: '0 auto' }}>
        <Bubble ref={chartRef} data={chartData} options={buildOptions()} />
      </div>
    </div>
  );
}
