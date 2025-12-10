import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

interface Task {
  id: string;
  title: string;
}

const conflictTypeOptions = [
  'Resource Conflict',
  'Timing Conflict',
  'Dependency Conflict',
  'Scheduling Conflict',
  'Communication Conflict',
  'Task Overlap Conflict',
  'Overdue Conflict',
  'Custom'
];

const ReportConflict = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskId, setTaskId] = useState('');
  const [conflictType, setConflictType] = useState('Resource Conflict');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    (async () => {
      const res = await api.getTasks();
      if (res.error) {
        toast.error(res.error);
      } else {
        setTasks(res.data || []);
      }
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskId || !description) {
      toast.error('Please select a task and enter a description');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.reportConflict({
        task_id: taskId,
        conflict_type: conflictType,
        description,
        reported_by: user?.username
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success('Conflict reported');
        navigate('/conflicts');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to report conflict');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-full md:max-w-4xl lg:max-w-5xl mx-auto p-10 md:p-12 space-y-10">

        {/* HEADER */}
        <div className="text-center space-y-3">
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-purple-700">
            Report a Conflict
          </h1>
          <p className="text-purple-500 text-lg md:text-xl">
            Log a conflict manually. It will appear on your conflict dashboard.
          </p>
        </div>

        {/* FORM CARD */}
        <form
          onSubmit={handleSubmit}
          className="
            space-y-8 
            bg-purple-100 
            border border-purple-300 
            rounded-2xl 
            p-10 md:p-12 
            shadow-xl 
            backdrop-blur-sm
          "
        >

          {/* TASK */}
          <div className="space-y-2">
            <label className="text-base md:text-lg font-semibold text-purple-700">Task</label>
            <select
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              className="
                w-full rounded-xl border border-purple-300 
                px-5 py-4 md:py-5 bg-white 
                focus:outline-none focus:ring-3 focus:ring-purple-400
              "
            >
              <option value="">Select a task...</option>
              {tasks.map(t => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>

          {/* CONFLICT TYPE */}
          <div className="space-y-2">
            <label className="text-base md:text-lg font-semibold text-purple-700">Conflict Type</label>
            <select
              value={conflictType}
              onChange={(e) => setConflictType(e.target.value)}
              className="
                w-full rounded-xl border border-purple-300 
                px-5 py-4 md:py-5 bg-white 
                focus:outline-none focus:ring-3 focus:ring-purple-400
              "
            >
              {conflictTypeOptions.map(o => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>

          {/* DESCRIPTION */}
          <div className="space-y-2">
            <label className="text-base md:text-lg font-semibold text-purple-700">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the conflict scenario..."
              className="
                w-full min-h-[200px] md:min-h-[260px] rounded-xl border border-purple-300 
                px-5 py-4 md:py-5 bg-white 
                focus:outline-none focus:ring-3 focus:ring-purple-400
              "
            />
          </div>

          {/* BUTTON */}
          <button
            type="submit"
            disabled={submitting}
            className="
              w-full 
              bg-purple-600 
              hover:bg-purple-700 
              text-white 
              py-4 md:py-5
              rounded-2xl 
              text-base md:text-lg font-semibold 
              shadow-lg 
              transition-all 
              disabled:opacity-50
            "
          >
            {submitting ? 'Submitting...' : 'Submit Conflict'}
          </button>

        </form>
      </div>
    </Layout>
  );
};

export default ReportConflict;
