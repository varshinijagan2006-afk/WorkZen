import { useEffect, useState } from 'react';
import { Calendar, Clock, User as UserIcon, X } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { parseApiError } from '../../utils/apiErrors';
import { OverdueBadge, PriorityBadge, StatusBadge } from '../common/Badges';

export default function TaskDetailModal({ taskId, open, onClose, teams, onUpdated }) {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!open || !taskId) return;
    let active = true;
    setLoading(true);
    api
      .get(`/tasks/${taskId}`)
      .then(({ data }) => {
        if (active) setTask(data.task);
      })
      .catch((err) => {
        toast.error(parseApiError(err, 'Failed to load task details.').message);
        onClose();
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, taskId, onClose, toast]);

  if (!open) return null;

  const canChangeStatus = Boolean(
    task && (isAdmin || task.assigned_to === user?.id)
  );
  const teamMembers =
    teams.find((t) => t.id === task?.team_id)?.members || [];

  const handleStatusChange = async (nextStatus) => {
    if (!task) return;
    setUpdating(true);
    try {
      const { data } = await api.patch(`/tasks/${task.id}/status`, {
        status: nextStatus,
      });
      setTask(data.task);
      onUpdated?.(data.task);
      toast.success('Status updated.');
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setUpdating(false);
    }
  };

  const handleAssignChange = async (nextAssignee) => {
    if (!task) return;
    setUpdating(true);
    try {
      const { data } = await api.patch(`/tasks/${task.id}/assign`, {
        assigned_to: nextAssignee ? Number(nextAssignee) : null,
      });
      setTask(data.task);
      onUpdated?.(data.task);
      toast.success('Assignee updated.');
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17221D]/30 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-2xl bg-white border border-[#E5E9E3] rounded-2xl shadow-soft overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E9E3]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#78827B]">
              {task?.team?.name || 'Task Details'}
            </span>
            {task?.is_overdue && <OverdueBadge />}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#78827B] hover:text-[#17221D] hover:bg-[#F5F6F2]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[80vh] overflow-y-auto space-y-6">
          {loading || !task ? (
            <div className="py-12 flex justify-center">
              <div className="w-7 h-7 border-2 border-[#6D9B80] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              <div>
                <h2 className="text-xl font-bold text-[#17221D] mb-2.5">
                  {task.title}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <StatusBadge status={task.status} />
                  <PriorityBadge priority={task.priority} />
                  {task.due_date && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                        task.is_overdue
                          ? 'border-[#E99578]/50 bg-[#FDF1EC] text-[#B85D40]'
                          : 'border-[#E5E9E3] bg-[#F5F6F2] text-[#78827B]'
                      }`}
                    >
                      <Calendar className="w-3 h-3" />
                      Due {task.due_date}
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#78827B] leading-relaxed whitespace-pre-line">
                  {task.description || 'No description provided.'}
                </p>
              </div>

              {/* Quick actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#F5F6F2] border border-[#E5E9E3]">
                <div>
                  <label className="block text-xs font-semibold text-[#78827B] mb-1.5">
                    Status
                  </label>
                  <select
                    value={task.status}
                    disabled={!canChangeStatus || updating}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="w-full wz-select disabled:opacity-60"
                  >
                    <option value="todo">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#78827B] mb-1.5">
                    Assigned To
                  </label>
                  {isAdmin ? (
                    <select
                      value={task.assigned_to || ''}
                      disabled={updating}
                      onChange={(e) => handleAssignChange(e.target.value)}
                      className="w-full wz-select disabled:opacity-60"
                    >
                      <option value="">Unassigned</option>
                      {teamMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#E5E9E3] text-sm text-[#17221D]">
                      <UserIcon className="w-4 h-4 text-[#6D9B80]" />
                      <span>{task.assignee?.name || 'Unassigned'}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Activity Timeline */}
              <div>
                <h3 className="text-sm font-bold text-[#17221D] mb-3 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#6D9B80]" />
                  Activity Log
                </h3>
                {task.activities?.length ? (
                  <div className="space-y-2.5">
                    {task.activities.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-[#F5F6F2] border border-[#E5E9E3] text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#17221D]">
                            {act.user?.name || 'System'}
                          </span>{' '}
                          <span className="text-[#78827B] capitalize">
                            {act.action.replace('_', ' ')}
                          </span>
                          {act.old_value && act.new_value && (
                            <span className="text-[#78827B]">
                              {' '}
                              from{' '}
                              <span className="text-[#17221D] font-medium">
                                {act.old_value}
                              </span>{' '}
                              to{' '}
                              <span className="text-[#4A755C] font-semibold">
                                {act.new_value}
                              </span>
                            </span>
                          )}
                          {!act.old_value && act.new_value && (
                            <span className="text-[#78827B]">
                              :{' '}
                              <span className="text-[#17221D] font-medium">
                                {act.new_value}
                              </span>
                            </span>
                          )}
                        </div>
                        <span className="text-[#78827B] whitespace-nowrap">
                          {new Date(act.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#78827B]">
                    No activity recorded yet.
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
