import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { useTheme } from '../../context/ThemeContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend
);

export function RevenueGrowthChart({ timeline = [] }) {
  const { isDark } = useTheme();
  const labels = timeline.map((item) => item.label);
  const revenueData = timeline.map((item) => item.revenue);
  const userData = timeline.map((item) => item.newUsers);

  const gridColor = isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(15, 23, 42, 0.06)';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  const data = {
    labels,
    datasets: [
      {
        label: 'Revenue ($)',
        data: revenueData,
        borderColor: '#6366f1',
        backgroundColor: (context) => {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if (!chartArea) return 'rgba(99, 102, 241, 0.18)';
          const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
          gradient.addColorStop(1, 'rgba(99, 102, 241, 0.0)');
          return gradient;
        },
        fill: true,
        tension: 0.38,
        pointRadius: 3,
        pointHoverRadius: 6,
        yAxisID: 'y',
      },
      {
        label: 'New Signups',
        data: userData,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.15)',
        borderDash: [5, 5],
        tension: 0.35,
        pointRadius: 2.5,
        pointHoverRadius: 5,
        yAxisID: 'y1',
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: {
          color: tickColor,
          usePointStyle: true,
          boxWidth: 8,
          font: { size: 12, weight: '500' },
        },
      },
      tooltip: {
        backgroundColor: isDark ? '#0f172a' : '#ffffff',
        titleColor: isDark ? '#f8fafc' : '#0f172a',
        bodyColor: isDark ? '#cbd5e1' : '#334155',
        borderColor: isDark ? '#334155' : '#e2e8f0',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 10,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: tickColor, maxTicksLimit: 8, font: { size: 11 } },
      },
      y: {
        type: 'linear',
        position: 'left',
        grid: { color: gridColor },
        ticks: {
          color: tickColor,
          font: { size: 11 },
          callback: (val) => `$${Number(val).toLocaleString()}`,
        },
      },
      y1: {
        type: 'linear',
        position: 'right',
        grid: { drawOnChartArea: false },
        ticks: {
          color: tickColor,
          stepSize: 1,
          precision: 0,
          font: { size: 11 },
        },
      },
    },
  };

  return (
    <div className="h-72 sm:h-80 w-full">
      <Line data={data} options={options} />
    </div>
  );
}

export function RoleDistributionChart({ roleDistribution = [] }) {
  const { isDark } = useTheme();
  const labels = roleDistribution.map(
    (item) => item.role.charAt(0).toUpperCase() + item.role.slice(1)
  );
  const counts = roleDistribution.map((item) => item.count);

  const data = {
    labels,
    datasets: [
      {
        data: counts,
        backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#ec4899'],
        borderColor: isDark ? '#0f172a' : '#ffffff',
        borderWidth: 3,
        hoverOffset: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: isDark ? '#cbd5e1' : '#475569',
          usePointStyle: true,
          padding: 16,
          font: { size: 12 },
        },
      },
      tooltip: {
        backgroundColor: isDark ? '#0f172a' : '#ffffff',
        titleColor: isDark ? '#f8fafc' : '#0f172a',
        bodyColor: isDark ? '#cbd5e1' : '#334155',
        borderColor: isDark ? '#334155' : '#e2e8f0',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
      },
    },
  };

  return (
    <div className="h-64 w-full">
      <Doughnut data={data} options={options} />
    </div>
  );
}

export function ActivityEventsChart({ timeline = [] }) {
  const { isDark } = useTheme();
  const recentSlice = timeline.slice(-10);

  const data = {
    labels: recentSlice.map((t) => t.label),
    datasets: [
      {
        label: 'System Events',
        data: recentSlice.map((t) => t.activities),
        backgroundColor: 'rgba(99, 102, 241, 0.85)',
        hoverBackgroundColor: '#4f46e5',
        borderRadius: 6,
        maxBarThickness: 28,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#0f172a' : '#ffffff',
        titleColor: isDark ? '#f8fafc' : '#0f172a',
        bodyColor: isDark ? '#cbd5e1' : '#334155',
        borderColor: isDark ? '#334155' : '#e2e8f0',
        borderWidth: 1,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: isDark ? '#94a3b8' : '#64748b', font: { size: 11 } },
      },
      y: {
        grid: { color: isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.06)' },
        ticks: {
          color: isDark ? '#94a3b8' : '#64748b',
          stepSize: 1,
          precision: 0,
          font: { size: 11 },
        },
      },
    },
  };

  return (
    <div className="h-64 w-full">
      <Bar data={data} options={options} />
    </div>
  );
}
