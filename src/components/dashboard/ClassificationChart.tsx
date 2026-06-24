import { useEffect, useRef } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Scatter } from 'react-chartjs-2';
import type { ClassificationData } from '@/types';
import { QUADRANT_INFO } from '@/lib/constants/quadrants';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ClassificationChartProps {
  data: ClassificationData[];
}

export function ClassificationChart({ data }: ClassificationChartProps) {
  const chartRef = useRef<ChartJS<'scatter'>>(null);

  const chartData = {
    datasets: [
      {
        label: 'Deep Dank Scholar',
        data: [{ x: -50, y: 50, r: (data.find(d => d.quadrant === 'DDS')?.count || 0) * 2 }],
        backgroundColor: 'rgba(76, 175, 80, 0.6)',
        borderColor: QUADRANT_INFO.DDS.color,
        borderWidth: 2
      },
      {
        label: 'Pure Normie Strategist',
        data: [{ x: 50, y: 50, r: (data.find(d => d.quadrant === 'PNS')?.count || 0) * 2 }],
        backgroundColor: 'rgba(33, 150, 243, 0.6)',
        borderColor: QUADRANT_INFO.PNS.color,
        borderWidth: 2
      },
      {
        label: 'Casual Memelord',
        data: [{ x: -50, y: -50, r: (data.find(d => d.quadrant === 'CML')?.count || 0) * 2 }],
        backgroundColor: 'rgba(255, 152, 0, 0.6)',
        borderColor: QUADRANT_INFO.CML.color,
        borderWidth: 2
      },
      {
        label: 'Mainstream Voter',
        data: [{ x: 50, y: -50, r: (data.find(d => d.quadrant === 'MV')?.count || 0) * 2 }],
        backgroundColor: 'rgba(244, 67, 54, 0.6)',
        borderColor: QUADRANT_INFO.MV.color,
        borderWidth: 2
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: true,
    aspectRatio: 1,
    plugins: {
      legend: {
        display: true,
        position: 'bottom' as const,
        labels: {
          color: 'hsl(240, 10%, 92%)',
          font: {
            size: 12
          },
          padding: 15
        }
      },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            const label = context.dataset.label || '';
            const count = Math.round(context.raw.r / 2);
            return `${label}: ${count} users`;
          }
        }
      }
    },
    scales: {
      x: {
        min: -100,
        max: 100,
        grid: {
          color: 'rgba(255, 255, 255, 0.1)',
          lineWidth: 1
        },
        ticks: {
          display: false
        },
        border: {
          color: 'rgba(255, 255, 255, 0.3)'
        }
      },
      y: {
        min: -100,
        max: 100,
        grid: {
          color: 'rgba(255, 255, 255, 0.1)',
          lineWidth: 1
        },
        ticks: {
          display: false
        },
        border: {
          color: 'rgba(255, 255, 255, 0.3)'
        }
      }
    }
  };

  useEffect(() => {
    const chart = chartRef.current;
    if (chart) {
      chart.update();
    }
  }, [data]);

  return (
    <div className="w-full h-full flex items-center justify-center p-4">
      <div className="w-full max-w-2xl aspect-square">
        <Scatter ref={chartRef} data={chartData} options={options} />
      </div>
    </div>
  );
}
