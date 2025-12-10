import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  TrendingUp
} from 'lucide-react';
import { Task, ConflictReport } from '@/types';
import { api } from '@/lib/api';
import { toast } from 'sonner';

const Dashboard = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [conflicts, setConflicts] = useState<ConflictReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = async () => {
    setIsLoading(true);
    try {
      const [tasksRes, storedConflictsRes] = await Promise.all([
        api.getTasks(),
        api.getConflicts()
      ]);

      if (tasksRes.data) setTasks(tasksRes.data as Task[]);

      if (storedConflictsRes.data) {
        const list = Array.isArray(storedConflictsRes.data)
          ? storedConflictsRes.data
          : [];

        const unique = new Map<string, any>();
        for (const c of list) {
          const key = `${c.task_id}|${c.conflict_type}|${c.description}`;
          if (!unique.has(key)) unique.set(key, c);
        }
        setConflicts(Array.from(unique.values()));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const runDetection = async () => {
    setIsLoading(true);
    try {
      const detectionRes = await api.detectConflicts();
      if (detectionRes.data) {
        const payload = detectionRes.data as any;
        const detected = payload.conflicts || [];
        toast.success(`Detected ${detected.length} conflicts`);
      } else if (detectionRes.error) {
        toast.error(detectionRes.error);
      }
      await refreshData();
    } catch (e: any) {
      toast.error(e.message || 'Detection failed');
    } finally {
      setIsLoading(false);
    }
  };

  const stats = {
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'completed').length,
    inProgress: tasks.filter(t => t.status === 'in_progress').length,
    conflicts: conflicts.filter(c => !c.resolved).length
  };

  const getConflictColor = (type: string) => {
    switch (type) {
      case 'resource':
        return 'destructive';
      case 'dependency':
        return 'warning';
      case 'schedule':
        return 'default';
      default:
        return 'secondary';
    }
  };

  // Lightweight bar chart for task status
  const TaskStatusChart = () => {
    const total = stats.total || 1;
    const completedPct = (stats.completed / total) * 100;
    const inProgressPct = (stats.inProgress / total) * 100;
    const pendingPct = ((stats.total - stats.completed - stats.inProgress) / total) * 100;

    return (
      <div className="w-full bg-gray-100 rounded-full h-6 overflow-hidden flex">
        <div
          className="bg-green-500 h-full"
          style={{ width: `${completedPct}%` }}
          title={`Completed: ${stats.completed}`}
        />
        <div
          className="bg-blue-500 h-full"
          style={{ width: `${inProgressPct}%` }}
          title={`In Progress: ${stats.inProgress}`}
        />
        <div
          className="bg-yellow-400 h-full"
          style={{ width: `${pendingPct}%` }}
          title={`Pending: ${stats.total - stats.completed - stats.inProgress}`}
        />
      </div>
    );
  };

  // Lightweight bar chart for conflict overview
  const ConflictChart = () => {
    const total = stats.total || 1;
    const activePct = (stats.conflicts / total) * 100;
    const resolvedPct = ((stats.total - stats.conflicts) / total) * 100;

    return (
      <div className="w-full bg-gray-100 rounded-full h-6 overflow-hidden flex">
        <div
          className="bg-red-500 h-full"
          style={{ width: `${activePct}%` }}
          title={`Active Conflicts: ${stats.conflicts}`}
        />
        <div
          className="bg-green-400 h-full"
          style={{ width: `${resolvedPct}%` }}
          title={`Resolved: ${stats.total - stats.conflicts}`}
        />
      </div>
    );
  };

  return (
    <Layout>
      <div className="container mx-auto p-6 space-y-8 min-h-screen
        bg-gradient-to-r from-white via-purple-100 to-white
        animate-gradient-x
        ">

        {/* HEADER */}
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-extrabold bg-gradient-to-r from-indigo-500 to-purple-600 text-transparent bg-clip-text">
            Dashboard Overview
          </h1>
          <p className="text-gray-500">
            Real-time insights into task performance & conflict detection
          </p>
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            disabled={isLoading}
            onClick={refreshData}
            className="border-indigo-500 text-indigo-500 hover:bg-indigo-500 hover:text-white transition-all"
          >
            Refresh
          </Button>
          <Button
            onClick={runDetection}
            disabled={isLoading}
            className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md hover:opacity-90 transition-all"
          >
            Run Detection
          </Button>
        </div>

        {/* STATS CARDS */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[ 
            { title: 'Total Tasks', value: stats.total, icon: <TrendingUp className="h-6 w-6 text-indigo-500" />, border: 'border-indigo-200' },
            { title: 'In Progress', value: stats.inProgress, icon: <Clock className="h-6 w-6 text-blue-500" />, border: 'border-blue-200' },
            { title: 'Completed', value: stats.completed, icon: <CheckCircle2 className="h-6 w-6 text-green-500" />, border: 'border-green-200' },
            { title: 'Active Conflicts', value: stats.conflicts, icon: <AlertTriangle className="h-6 w-6 text-red-500" />, border: 'border-red-200' }
          ].map((card) => (
            <Card
              key={card.title}
              className={`hover:shadow-lg hover:scale-[1.03] transition-all border ${card.border} bg-white`}
            >
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold">{card.value}</span>
                  {card.icon}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* TASK STATUS LIGHTWEIGHT CHART */}
        <Card className="hover:shadow-lg transition-all border border-gray-200 bg-white">
          <CardHeader>
            <CardTitle>Task Status Overview</CardTitle>
            <CardDescription>Distribution of tasks by status</CardDescription>
          </CardHeader>
          <CardContent>
            <TaskStatusChart />
          </CardContent>
        </Card>

        {/* CONFLICT LIGHTWEIGHT CHART */}
        <Card className="hover:shadow-lg transition-all border border-gray-200 bg-white">
          <CardHeader>
            <CardTitle>Conflict Overview</CardTitle>
            <CardDescription>Resolved vs Active Conflicts</CardDescription>
          </CardHeader>
          <CardContent>
            <ConflictChart />
          </CardContent>
        </Card>

        {/* RECENT CONFLICTS */}
        <Card className="shadow-sm border border-gray-200 hover:shadow-lg transition-all bg-white">
          <CardHeader>
            <CardTitle className="font-semibold text-lg">Recent Conflicts</CardTitle>
            <CardDescription>Unresolved conflicts detected from tasks</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-center text-gray-500 py-8">Loading conflicts...</p>
            ) : conflicts.filter(c => !c.resolved).length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <p className="text-lg font-medium">All Clear!</p>
                <p className="text-sm text-gray-500">No active conflicts detected</p>
              </div>
            ) : (
              <div className="space-y-3">
                {conflicts
                  .filter(c => !c.resolved)
                  .slice(0, 5)
                  .map(conflict => (
                    <div
                      key={conflict.id}
                      className="p-4 rounded-xl bg-gray-50 hover:bg-gray-100 transition-all border border-gray-200"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={getConflictColor(conflict.conflict_type)}>
                          {conflict.conflict_type}
                        </Badge>
                        <Badge variant="outline" className="text-red-600 border-red-400">
                          Unresolved
                        </Badge>
                      </div>
                      <p className="font-medium text-sm">{conflict.description}</p>
                      {conflict.resolution_suggestion && (
                        <p className="text-sm text-gray-500 mt-1">💡 {conflict.resolution_suggestion}</p>
                      )}
                      <p className="text-xs text-gray-400 mt-2">
                        Task ID: {conflict.task_id} • {new Date(conflict.detected_on).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>

      </div>

      <style jsx>{`
        @keyframes gradient-x {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient-x {
          background-size: 200% 200%;
          animation: gradient-x 15s ease infinite;
        }
      `}</style>
    </Layout>
  );
};

export default Dashboard;
