import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { parseApiError } from '../../utils/apiErrors';

const emptyForm = {
  team_id: '',
  assigned_to: '',
  title: '',
  description: '',
  priority: 'medium',
  status: 'todo',
  start_date: '',
  due_date: '',
};

export default function TaskModal({ open, onClose, task, teams, onSaved }) {
  const toast = useToast();
  const isEditing = Boolean(task);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (task) {
      setForm({
        team_id: String(task.team_id || ''),
        assigned_to: task.assigned_to ? String(task.assigned_to) : '',
        title: task.title || '',
        description: task.description || '',
        priority: task.priority || 'medium',
        status: task.status || 'todo',
        start_date: task.start_date || '',
        due_date: task.due_date || '',
      });
    } else {
      setForm({
        ...emptyForm,
        team_id: teams[0]?.id ? String(teams[0].id) : '',
      });
    }
  }, [open, task, teams]);

  const teamMembers = useMemo(() => {
    const selectedTeam = teams.find((t) => String(t.id) === String(form.team_id));
    return selectedTeam?.members || [];
  }, [teams, form.team_id]);

  if (!open) return null;

  const handleTeamChange = (nextTeamId) => {
    setForm((prev) => ({
      ...prev,
      team_id: nextTeamId,
      assigned_to: '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});

    const payload = {
      team_id: Number(form.team_id),
      assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
      title: form.title,
      description: form.description || null,
      priority: form.priority,
      status: form.status,
      start_date: form.start_date || null,
      due_date: form.due_date || null,
    };

    try {
      if (isEditing) {
        const { data } = await api.put(`/tasks/${task.id}`, payload);
        toast.success('Task updated.');
        onSaved(data.task);
      } else {
        const { data } = await api.post('/tasks', payload);
        toast.success('Task created.');
        onSaved(data.task);
      }
      onClose();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to save task.');
      setErrors(parsed.errors);
      toast.error(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17221D]/30 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-lg bg-white border border-[#E5E9E3] rounded-2xl shadow-soft overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E9E3]">
          <h2 className="text-lg font-bold text-[#17221D]">
            {isEditing ? 'Edit Task' : 'Create Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#78827B] hover:text-[#17221D] hover:bg-[#F5F6F2]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-[#17221D] mb-1.5">
              Title *
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
              placeholder="e.g., Implement task filter API"
              className="wz-input"
            />
            {errors.title && (
              <p className="text-xs text-[#B85D40] mt-1">{errors.title[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17221D] mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional task details or acceptance criteria..."
              className="wz-input"
            />
            {errors.description && (
              <p className="text-xs text-[#B85D40] mt-1">{errors.description[0]}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#17221D] mb-1.5">
                Team *
              </label>
              <select
                value={form.team_id}
                onChange={(e) => handleTeamChange(e.target.value)}
                required
                className="wz-input"
              >
                <option value="">Select a team</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              {errors.team_id && (
                <p className="text-xs text-[#B85D40] mt-1">{errors.team_id[0]}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17221D] mb-1.5">
                Assignee (Team Members)
              </label>
              <select
                value={form.assigned_to}
                onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
                className="wz-input"
              >
                <option value="">Unassigned</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.team_role || m.role})
                  </option>
                ))}
              </select>
              {errors.assigned_to && (
                <p className="text-xs text-[#B85D40] mt-1">{errors.assigned_to[0]}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#17221D] mb-1.5">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="wz-input"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17221D] mb-1.5">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="wz-input"
              >
                <option value="todo">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#17221D] mb-1.5">
                Start Date
              </label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="wz-input"
              />
              {errors.start_date && (
                <p className="text-xs text-[#B85D40] mt-1">{errors.start_date[0]}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17221D] mb-1.5">
                Due Date
              </label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="wz-input"
              />
              {errors.due_date && (
                <p className="text-xs text-[#B85D40] mt-1">{errors.due_date[0]}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5E9E3]">
            <button type="button" onClick={onClose} className="wz-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="wz-btn-primary">
              {submitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
