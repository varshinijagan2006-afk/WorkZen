import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { parseApiError } from '../utils/apiErrors';
import TaskCollectionView from '../components/tasks/TaskCollectionView';
import TaskModal from '../components/tasks/TaskModal';
import TaskDetailModal from '../components/tasks/TaskDetailModal';

const INITIAL_FILTERS = {
  search: '',
  status: '',
  priority: '',
  team: '',
  assignee: '',
  sort_by: 'created_at',
  sort_dir: 'desc',
  page: 1,
};

export default function TasksPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [detailTaskId, setDetailTaskId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search), 250);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    api
      .get('/teams')
      .then(({ data }) => setTeams(data.data || []))
      .catch(() => {});
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const effectiveFilters = { ...filters, search: debouncedSearch };
      const params = Object.fromEntries(
        Object.entries(effectiveFilters).filter(([, v]) => v !== '' && v !== null)
      );
      const { data } = await api.get('/tasks', { params });
      setTasks(data.data || []);
      setMeta(data.meta || null);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load tasks.').message);
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    filters.status,
    filters.priority,
    filters.team,
    filters.assignee,
    filters.sort_by,
    filters.sort_dir,
    filters.page,
    toast,
  ]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleFilterChange = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleQuickStatusChange = async (taskId, status) => {
    try {
      const { data } = await api.patch(`/tasks/${taskId}/status`, { status });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? data.task : t)));
      toast.success('Task status updated.');
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const handleDeleteTask = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await api.delete(`/tasks/${task.id}`);
      toast.success('Task deleted.');
      fetchTasks();
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  return (
    <>
      <TaskCollectionView
        title="All Tasks"
        subtitle="Filter, sort, and track team deliverables"
        tasks={tasks}
        meta={meta}
        loading={loading}
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={() => setFilters(INITIAL_FILTERS)}
        teams={teams}
        canCreate={teams.length > 0}
        onCreateClick={() => {
          setEditingTask(null);
          setModalOpen(true);
        }}
        onSelectTask={(task) => setDetailTaskId(task.id)}
        onEditTask={(task) => {
          setEditingTask(task);
          setModalOpen(true);
        }}
        onDeleteTask={handleDeleteTask}
        onQuickStatusChange={handleQuickStatusChange}
      />

      <TaskModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        task={editingTask}
        teams={teams}
        onSaved={() => fetchTasks()}
      />

      <TaskDetailModal
        open={Boolean(detailTaskId)}
        taskId={detailTaskId}
        onClose={() => setDetailTaskId(null)}
        teams={teams}
        onUpdated={(updated) =>
          setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
        }
      />
    </>
  );
}
