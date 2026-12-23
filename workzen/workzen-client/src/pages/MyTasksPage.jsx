import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { parseApiError } from '../utils/apiErrors';
import TaskCollectionView from '../components/tasks/TaskCollectionView';
import TaskDetailModal from '../components/tasks/TaskDetailModal';

const INITIAL_FILTERS = {
  search: '',
  status: '',
  priority: '',
  team: '',
  sort_by: 'due_date',
  sort_dir: 'asc',
  page: 1,
};

export default function MyTasksPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailTaskId, setDetailTaskId] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');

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

  const fetchMyTasks = useCallback(async () => {
    setLoading(true);
    try {
      const effectiveFilters = { ...filters, search: debouncedSearch };
      const params = Object.fromEntries(
        Object.entries(effectiveFilters).filter(([, v]) => v !== '' && v !== null)
      );
      const { data } = await api.get('/tasks/my', { params });
      setTasks(data.data || []);
      setMeta(data.meta || null);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load your tasks.').message);
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    filters.status,
    filters.priority,
    filters.team,
    filters.sort_by,
    filters.sort_dir,
    filters.page,
    toast,
  ]);

  useEffect(() => {
    fetchMyTasks();
  }, [fetchMyTasks]);

  const handleQuickStatusChange = async (taskId, status) => {
    try {
      const { data } = await api.patch(`/tasks/${taskId}/status`, { status });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? data.task : t)));
      toast.success('Status updated.');
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  return (
    <>
      <TaskCollectionView
        title="My Tasks"
        subtitle="Tasks assigned directly to you"
        tasks={tasks}
        meta={meta}
        loading={loading}
        filters={filters}
        onFilterChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
        onResetFilters={() => setFilters(INITIAL_FILTERS)}
        teams={teams}
        showAssigneeFilter={false}
        canCreate={false}
        onSelectTask={(task) => setDetailTaskId(task.id)}
        onQuickStatusChange={handleQuickStatusChange}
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
