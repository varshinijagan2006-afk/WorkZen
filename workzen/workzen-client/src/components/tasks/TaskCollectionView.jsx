import { useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Table2,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { OverdueBadge, PriorityBadge, StatusBadge } from '../common/Badges';

const BOARD_COLUMNS = [
  { key: 'todo', label: 'Pending', dot: 'bg-[#78827B]' },
  { key: 'in_progress', label: 'In Progress', dot: 'bg-[#6D9B80]' },
  { key: 'completed', label: 'Completed', dot: 'bg-[#17221D]' },
];

export default function TaskCollectionView({
  title,
  subtitle,
  tasks,
  meta,
  loading,
  filters,
  onFilterChange,
  onResetFilters,
  teams = [],
  showTeamFilter = true,
  showAssigneeFilter = true,
  canCreate = true,
  onCreateClick,
  onSelectTask,
  onEditTask,
  onDeleteTask,
  onQuickStatusChange,
}) {
  const { user, isAdmin } = useAuth();
  const [viewMode, setViewMode] = useState('table');

  const assigneeOptions = (() => {
    const map = new Map();
    teams.forEach((team) => {
      (team.members || []).forEach((m) => map.set(m.id, m));
    });
    return Array.from(map.values());
  })();

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.status ||
      filters.priority ||
      filters.team ||
      filters.assignee
  );

  const canChangeStatus = (task) => isAdmin || task.assigned_to === user?.id;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#17221D] tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm font-medium text-[#78827B] mt-0.5">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Table / Board toggle */}
          <div className="inline-flex rounded-xl bg-white border border-[#E5E9E3] p-1 shadow-card">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'table'
                  ? 'bg-[#E7F0E9] text-[#17221D]'
                  : 'text-[#78827B] hover:text-[#17221D]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'board'
                  ? 'bg-[#E7F0E9] text-[#17221D]'
                  : 'text-[#78827B] hover:text-[#17221D]'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              Board
            </button>
          </div>

          {canCreate && onCreateClick && (
            <button
              type="button"
              onClick={onCreateClick}
              className="wz-btn-primary"
            >
              <Plus className="w-4 h-4" />
              New Task
            </button>
          )}
        </div>
      </div>

      {/* Filters & Sorting Bar */}
      <div className="wz-card p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="relative lg:col-span-4">
            <Search className="w-4 h-4 text-[#78827B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFilterChange({ search: e.target.value, page: 1 })}
              placeholder="Search tasks by title..."
              className="wz-input pl-9"
            />
          </div>

          <select
            value={filters.status}
            onChange={(e) => onFilterChange({ status: e.target.value, page: 1 })}
            className="lg:col-span-2 wz-select"
          >
            <option value="">All Statuses</option>
            <option value="todo">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={filters.priority}
            onChange={(e) => onFilterChange({ priority: e.target.value, page: 1 })}
            className="lg:col-span-2 wz-select"
          >
            <option value="">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {showTeamFilter && (
            <select
              value={filters.team}
              onChange={(e) => onFilterChange({ team: e.target.value, page: 1 })}
              className="lg:col-span-2 wz-select"
            >
              <option value="">All Teams</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}

          {showAssigneeFilter && (
            <select
              value={filters.assignee}
              onChange={(e) => onFilterChange({ assignee: e.target.value, page: 1 })}
              className="lg:col-span-2 wz-select"
            >
              <option value="">All Assignees</option>
              {assigneeOptions.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#E5E9E3]">
          <div className="flex items-center gap-2 pt-1">
            <span className="text-xs font-medium text-[#78827B]">Sort by:</span>
            <select
              value={filters.sort_by}
              onChange={(e) => onFilterChange({ sort_by: e.target.value, page: 1 })}
              className="px-3 py-1.5 rounded-lg bg-[#F5F6F2] border border-[#E5E9E3] text-xs font-medium text-[#17221D] focus:outline-none focus:border-[#6D9B80]"
            >
              <option value="created_at">Created Date</option>
              <option value="due_date">Due Date</option>
              <option value="priority">Priority</option>
              <option value="status">Status</option>
            </select>
            <button
              type="button"
              onClick={() =>
                onFilterChange({
                  sort_dir: filters.sort_dir === 'asc' ? 'desc' : 'asc',
                  page: 1,
                })
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F5F6F2] border border-[#E5E9E3] text-xs font-medium text-[#17221D] hover:border-[#6D9B80] transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#6D9B80]" />
              {filters.sort_dir === 'asc' ? 'Asc' : 'Desc'}
            </button>
          </div>

          {hasActiveFilters && onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D9B80] hover:text-[#59846B] pt-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Loading / Empty / Content */}
      {loading ? (
        <div className="wz-card p-12 flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-2 border-[#6D9B80] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-[#78827B]">Loading tasks...</p>
        </div>
      ) : tasks.length === 0 ? (
        <div className="wz-card p-12 text-center">
          <p className="text-base font-bold text-[#17221D]">
            No tasks match your filters
          </p>
          <p className="text-sm text-[#78827B] mt-1">
            Try clearing search/filters or create a new task.
          </p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="wz-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E9E3] text-xs font-bold uppercase tracking-wider text-[#78827B] bg-[#F5F6F2]/75">
                  <th className="py-3.5 px-5">Task</th>
                  <th className="py-3.5 px-4">Team</th>
                  <th className="py-3.5 px-4">Assignee</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Due Date</th>
                  {isAdmin && (onEditTask || onDeleteTask) && (
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E9E3] text-sm">
                {tasks.map((task) => (
                  <tr
                    key={task.id}
                    className={`hover:bg-[#F5F6F2]/60 transition-colors ${
                      task.is_overdue ? 'bg-[#FDF1EC]/35' : ''
                    }`}
                  >
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() => onSelectTask?.(task)}
                        className="text-left font-semibold text-[#17221D] hover:text-[#6D9B80] transition-colors"
                      >
                        {task.title}
                      </button>
                      {task.is_overdue && (
                        <div className="mt-1">
                          <OverdueBadge />
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#78827B]">
                      {task.team?.name || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#17221D]">
                      {task.assignee?.name || (
                        <span className="text-[#78827B] font-normal">
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <PriorityBadge priority={task.priority} />
                    </td>
                    <td className="py-3.5 px-4">
                      {canChangeStatus(task) && onQuickStatusChange ? (
                        <select
                          value={task.status}
                          onChange={(e) =>
                            onQuickStatusChange(task.id, e.target.value)
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#F5F6F2] border border-[#E5E9E3] text-xs font-semibold text-[#17221D] focus:outline-none focus:border-[#6D9B80]"
                        >
                          <option value="todo">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>
                      ) : (
                        <StatusBadge status={task.status} />
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {task.due_date ? (
                        <span
                          className={
                            task.is_overdue
                              ? 'text-[#B85D40] font-semibold'
                              : 'text-[#78827B] font-medium'
                          }
                        >
                          {task.due_date}
                        </span>
                      ) : (
                        <span className="text-[#78827B]">—</span>
                      )}
                    </td>
                    {isAdmin && (onEditTask || onDeleteTask) && (
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {onEditTask && (
                            <button
                              type="button"
                              onClick={() => onEditTask(task)}
                              className="p-1.5 rounded-lg text-[#78827B] hover:text-[#17221D] hover:bg-[#E7F0E9]"
                              title="Edit task"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          {onDeleteTask && (
                            <button
                              type="button"
                              onClick={() => onDeleteTask(task)}
                              className="p-1.5 rounded-lg text-[#78827B] hover:text-[#B85D40] hover:bg-[#FDF1EC]"
                              title="Delete task"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Card / Board View */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {BOARD_COLUMNS.map((col) => {
            const columnTasks = tasks.filter((t) => t.status === col.key);
            return (
              <div
                key={col.key}
                className="bg-white border border-[#E5E9E3] rounded-2xl p-4 shadow-card flex flex-col gap-3"
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-[#E5E9E3]">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                    <h3 className="text-sm font-bold text-[#17221D]">
                      {col.label}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F5F6F2] text-[#78827B] border border-[#E5E9E3]">
                    {columnTasks.length}
                  </span>
                </div>

                {columnTasks.length === 0 ? (
                  <p className="text-xs text-[#78827B] py-8 text-center">
                    No tasks in this column
                  </p>
                ) : (
                  <div className="space-y-3">
                    {columnTasks.map((task) => (
                      <div
                        key={task.id}
                        className={`p-4 rounded-xl bg-[#F5F6F2]/70 border transition-colors ${
                          task.is_overdue
                            ? 'border-[#E99578]/60 bg-[#FDF1EC]/40'
                            : 'border-[#E5E9E3] hover:border-[#6D9B80]/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <button
                            type="button"
                            onClick={() => onSelectTask?.(task)}
                            className="text-left text-sm font-semibold text-[#17221D] hover:text-[#6D9B80] transition-colors"
                          >
                            {task.title}
                          </button>
                          <PriorityBadge priority={task.priority} />
                        </div>

                        <p className="text-xs font-medium text-[#78827B] mb-3">
                          {task.team?.name} •{' '}
                          {task.assignee?.name || 'Unassigned'}
                        </p>

                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#E5E9E3]">
                          <div className="flex items-center gap-2 flex-wrap">
                            {task.due_date && (
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                  task.is_overdue
                                    ? 'text-[#B85D40]'
                                    : 'text-[#78827B]'
                                }`}
                              >
                                <Calendar className="w-3 h-3" />
                                {task.due_date}
                              </span>
                            )}
                            {task.is_overdue && <OverdueBadge />}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {canChangeStatus(task) && onQuickStatusChange && (
                              <select
                                value={task.status}
                                onChange={(e) =>
                                  onQuickStatusChange(task.id, e.target.value)
                                }
                                className="px-2 py-1 rounded-lg bg-white border border-[#E5E9E3] text-[11px] font-semibold text-[#17221D] focus:outline-none focus:border-[#6D9B80]"
                              >
                                <option value="todo">Pending</option>
                                <option value="in_progress">In Progress</option>
                                <option value="completed">Completed</option>
                              </select>
                            )}
                            {isAdmin && onEditTask && (
                              <button
                                type="button"
                                onClick={() => onEditTask(task)}
                                className="p-1 rounded-lg text-[#78827B] hover:text-[#17221D] hover:bg-[#E7F0E9]"
                                title="Edit task"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {meta && meta.last_page > 1 && (
        <div className="wz-card flex items-center justify-between px-5 py-3 text-sm">
          <p className="text-[#78827B] font-medium">
            Showing page{' '}
            <span className="text-[#17221D] font-bold">{meta.current_page}</span>{' '}
            of <span className="text-[#17221D] font-bold">{meta.last_page}</span> (
            {meta.total} tasks)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={meta.current_page <= 1}
              onClick={() => onFilterChange({ page: meta.current_page - 1 })}
              className="wz-btn-secondary py-1.5 px-3 text-xs disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </button>
            <button
              type="button"
              disabled={meta.current_page >= meta.last_page}
              onClick={() => onFilterChange({ page: meta.current_page + 1 })}
              className="wz-btn-secondary py-1.5 px-3 text-xs disabled:opacity-40 disabled:pointer-events-none"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
