
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  ListTodo,
  RefreshCw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { parseApiError } from '../utils/apiErrors';

const STATUS_COLORS = {
  todo: '#A3AAA5',
  in_progress: '#6D9B80',
  completed: '#385F4B',
};

const PRIORITY_COLORS = {
  low: '#A3AAA5',
  medium: '#6D9B80',
  high: '#E99578',
};

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  const item = payload[0];

  return (
    <div className="rounded-xl bg-white border border-[#E5E9E3] px-3.5 py-2 text-xs shadow-lg">
      <p className="font-semibold text-[#17221D]">
        {label || item.name || item.payload?.label}
      </p>
      <p className="text-[#78827B] mt-0.5">
        Tasks:{' '}
        <span className="font-bold text-[#6D9B80]">{item.value}</span>
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const { data } = await api.get('/dashboard/stats');
      setStats(data);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load dashboard metrics.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading) {
    return (
      <div className="bg-white border border-[#E5E9E3] rounded-2xl p-16 flex flex-col items-center justify-center gap-3 shadow-sm">
        <div className="w-8 h-8 border-2 border-[#6D9B80] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-[#78827B]">Loading dashboard insights...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="bg-white border border-[#E5E9E3] rounded-2xl p-10 text-center space-y-4 shadow-sm">
        <p className="text-sm text-[#C16E57]">
          {error || 'No dashboard data available.'}
        </p>
        <button
          type="button"
          onClick={fetchStats}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6D9B80] hover:bg-[#59846B] text-sm font-semibold text-white transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Tasks',
      value: stats.total,
      icon: Layers,
      accent: 'text-[#6D9B80] bg-[#E7F0E9]',
    },
    {
      label: 'Pending',
      value: stats.pending,
      icon: ListTodo,
      accent: 'text-[#78827B] bg-[#F1F3F0]',
    },
    {
      label: 'In Progress',
      value: stats.in_progress,
      icon: Clock,
      accent: 'text-[#6D9B80] bg-[#E7F0E9]',
    },
    {
      label: 'Completed',
      value: stats.completed,
      icon: CheckCircle2,
      accent: 'text-[#385F4B] bg-[#E7F0E9]',
    },
    {
      label: 'Overdue',
      value: stats.overdue,
      icon: AlertTriangle,
      accent: stats.overdue > 0
        ? 'text-[#C16E57] bg-[#FCEDE8]'
        : 'text-[#78827B] bg-[#F1F3F0]',
    },
  ];

  const statusData = stats.tasks_by_status || [];
  const priorityData = stats.tasks_by_priority || [];
  const productivity = stats.user_productivity || [];
  const activities = stats.recent_activities || [];

  const panelClass =
    'bg-white border border-[#E5E9E3] rounded-2xl p-6 shadow-[0_1px_3px_rgba(23,34,29,0.04)]';

  const headingClass = 'text-base font-semibold text-[#17221D]';
  const descriptionClass = 'text-xs text-[#78827B] mt-1';

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#17221D] tracking-tight">
            Welcome back, {user?.name}
          </h2>
          <p className="text-sm text-[#78827B] mt-1">
            {isAdmin
              ? 'Workspace-wide task velocity and team performance'
              : 'Task progress across your assigned teams'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/my-tasks"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E5E9E3] bg-white hover:bg-[#F5F6F2] text-sm font-medium text-[#17221D] transition-colors"
          >
            My Tasks
          </Link>

          <Link
            to="/tasks"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#6D9B80] hover:bg-[#59846B] text-sm font-semibold text-white transition-colors"
          >
            All Tasks
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              className="bg-white border border-[#E5E9E3] rounded-2xl p-5 flex items-center justify-between shadow-[0_1px_3px_rgba(23,34,29,0.04)]"
            >
              <div>
                <p className="text-xs font-medium text-[#78827B]">
                  {card.label}
                </p>
                <p className="text-3xl font-bold text-[#17221D] mt-2">
                  {card.value}
                </p>
              </div>

              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${card.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Status Chart */}
        <div className={panelClass}>
          <div className="mb-5">
            <h3 className={headingClass}>Tasks by Status</h3>
            <p className={descriptionClass}>
              Distribution across pending, active, and completed work
            </p>
          </div>

          {stats.total === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-[#78827B]">
              No tasks yet to chart.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={4}
                      stroke="none"
                    >
                      {statusData.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] || '#A3AAA5'}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-3">
                {statusData.map((item) => {
                  const pct = stats.total > 0
                    ? Math.round((item.count / stats.total) * 100)
                    : 0;

                  return (
                    <div
                      key={item.status}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9F7] border border-[#E9ECE7]"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{
                            backgroundColor:
                              STATUS_COLORS[item.status] || '#A3AAA5',
                          }}
                        />
                        <span className="text-sm text-[#465149]">
                          {item.label}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-sm font-semibold text-[#17221D]">
                          {item.count}
                        </span>
                        <span className="text-xs text-[#78827B] ml-1.5">
                          ({pct}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Priority Chart */}
        <div className={panelClass}>
          <div className="mb-5">
            <h3 className={headingClass}>Tasks by Priority</h3>
            <p className={descriptionClass}>
              Workload breakdown by urgency level
            </p>
          </div>

          {stats.total === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-[#78827B]">
              No tasks yet to chart.
            </div>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={priorityData}
                  margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#E9ECE7"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    stroke="#78827B"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke="#78827B"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F5F6F2' }}
                    content={<ChartTooltip />}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={56}>
                    {priorityData.map((entry) => (
                      <Cell
                        key={entry.priority}
                        fill={PRIORITY_COLORS[entry.priority] || '#6D9B80'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Productivity and Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Productivity */}
        <div className={panelClass}>
          <div className="mb-5">
            <h3 className={headingClass}>Team Productivity</h3>
            <p className={descriptionClass}>
              Completed tasks and completion rate per member
            </p>
          </div>

          {productivity.length === 0 ? (
            <p className="text-sm text-[#78827B] py-6">
              No team member productivity metrics yet.
            </p>
          ) : (
            <div className="space-y-4">
              {productivity.map((member) => (
                <div
                  key={member.user_id}
                  className="p-3.5 rounded-xl bg-[#F8F9F7] border border-[#E9ECE7]"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#17221D] truncate">
                        {member.name}
                      </p>
                      <p className="text-xs text-[#78827B] mt-0.5">
                        {member.completed_count} of {member.total_assigned}{' '}
                        assigned completed
                      </p>
                    </div>

                    <span className="text-sm font-bold text-[#6D9B80] shrink-0">
                      {member.completion_rate}%
                    </span>
                  </div>

                  <div className="h-2 w-full rounded-full bg-[#E9ECE7] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#6D9B80] transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(0, member.completion_rate))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className={panelClass}>
          <div className="mb-5">
            <h3 className={headingClass}>Recent Activity</h3>
            <p className={descriptionClass}>
              Latest task creations, edits, and status updates
            </p>
          </div>

          {activities.length === 0 ? (
            <p className="text-sm text-[#78827B] py-6">
              No recent activity recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {activities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-[#F8F9F7] border border-[#E9ECE7] text-xs"
                >
                  <div className="min-w-0">
                    <p className="text-[#465149]">
                      <span className="font-semibold text-[#17221D]">
                        {act.user?.name || 'System'}
                      </span>{' '}
                      <span className="text-[#78827B]">
                        {act.action.replace('_', ' ')}
                      </span>{' '}
                      {act.task?.title && (
                        <span className="font-medium text-[#17221D]">
                          “{act.task.title}”
                        </span>
                      )}
                    </p>

                    {act.old_value && act.new_value && (
                      <p className="text-[#78827B] mt-1">
                        {act.old_value} →{' '}
                        <span className="text-[#6D9B80] font-medium">
                          {act.new_value}
                        </span>
                      </p>
                    )}
                  </div>

                  <span className="text-[#78827B] whitespace-nowrap shrink-0">
                    {new Date(act.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
