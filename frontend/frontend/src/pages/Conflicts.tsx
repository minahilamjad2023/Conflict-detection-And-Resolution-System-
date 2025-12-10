import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';

interface ConflictReport {
  id: string;
  task_id: string;
  conflict_type: string;
  description: string;
  resolution_suggestion?: string;
  suggested_actions?: string[];
  resolved?: boolean;
  detected_on?: string;
  reported_by?: string;
}

const Conflicts = () => {
  const [conflicts, setConflicts] = useState<ConflictReport[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadStoredConflicts();
  }, []);

  const loadStoredConflicts = async () => {
    setIsLoading(true);
    try {
      const response = await api.getConflicts();
      if (response.data) {
        const list = Array.isArray(response.data) ? response.data : [];
        const uniqueMap = new Map<string, any>();
        for (const c of list) {
          const key = `${c.task_id}|${c.conflict_type}|${c.description}`;
          if (!uniqueMap.has(key)) uniqueMap.set(key, c);
        }
        setConflicts(Array.from(uniqueMap.values()) as any);
      } else {
        toast.error(response.error || 'Failed to load conflicts');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to load conflicts');
    } finally {
      setIsLoading(false);
    }
  };

  const detectConflicts = async () => {
    setIsLoading(true);
    try {
      const response = await api.detectConflicts();
      if (response.data) {
        const payload = response.data as any;
        const detected = payload.conflicts || [];
        toast.success(`Detected ${detected.length} new conflicts`);
        await loadStoredConflicts();
      } else {
        toast.error(response.error || 'Error during detection');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to detect conflicts');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResolve = async (id: string) => {
    try {
      const response = await api.resolveConflict(id, { resolved: true });
      if (response.error) toast.error(response.error);
      else {
        toast.success('Conflict resolved');
        detectConflicts();
      }
    } catch (err: any) {
      toast.error(err.message || 'Error resolving conflict');
    }
  };

  const getConflictColor = (type: string) => {
    if (type.toLowerCase().includes('resource')) return 'destructive';
    if (type.toLowerCase().includes('timing')) return 'warning';
    if (type.toLowerCase().includes('dependency')) return 'default';
    if (type.toLowerCase().includes('role')) return 'secondary';
    if (type.toLowerCase().includes('data')) return 'accent';
    return 'outline';
  };

  const unresolvedConflicts = conflicts.filter((c) => !c.resolved);
  const resolvedConflicts = conflicts.filter((c) => c.resolved);

  return (
    <Layout>
      <div className="container mx-auto p-6 space-y-8 bg-[#F7F2FF] min-h-screen">

        {/* ===================== HEADER ===================== */}
        <div>
          <h1
            className="text-4xl font-extrabold tracking-tight"
            style={{ color: '#7B2CBF' }}
          >
            Conflict Detection
          </h1>

          <p className="mt-1 text-gray-600 text-lg">
            Automatically detected conflicts across resources, tasks, and dependencies.
          </p>
        </div>

        {/* ===================== ACTION BUTTONS ===================== */}
        <div className="flex gap-3 justify-end">
          <Button
            onClick={loadStoredConflicts}
            variant="secondary"
            disabled={isLoading}
          >
            Refresh
          </Button>

          <Button
            onClick={detectConflicts}
            disabled={isLoading}
            className="bg-purple-500 hover:bg-purple-600 text-white"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? 'Detecting...' : 'Run Detection'}
          </Button>
        </div>

        {/* ===================== TOP STAT CARDS ===================== */}
        <div className="grid gap-4 md:grid-cols-3">
          {/* TOTAL */}
          <Card className="bg-purple-200 border border-purple-400 text-black transition-all hover:scale-[1.03] hover:shadow-xl hover:border-purple-600 cursor-pointer">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Total Conflicts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{conflicts.length}</div>
            </CardContent>
          </Card>

          {/* UNRESOLVED */}
          <Card className="bg-[#EDE4FF] border border-[#D6C9FF] text-black transition-all hover:scale-[1.03] hover:shadow-xl hover:border-[#B9A6FF] cursor-pointer">
            <CardHeader className="flex justify-between items-center">
              <CardTitle className="text-sm font-semibold text-[#7B2CBF]">Unresolved</CardTitle>
              <AlertTriangle className="h-5 w-5 text-[#7B2CBF]" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-[#7B2CBF]">{unresolvedConflicts.length}</div>
            </CardContent>
          </Card>

         {/* RESOLVED */}
<Card className="bg-purple-200 border border-purple-400 text-black transition-all hover:scale-[1.03] hover:shadow-xl hover:border-purple-600 cursor-pointer">
  <CardHeader className="flex justify-between items-center">
    <CardTitle className="text-sm font-semibold">Resolved</CardTitle>
    <CheckCircle2 className="h-5 w-5 text-purple-700" />
  </CardHeader>
  <CardContent>
    <div className="text-3xl font-bold">{resolvedConflicts.length}</div>
  </CardContent>
</Card>
        </div>

        {/* ===================== ACTIVE CONFLICTS ===================== */}
        {unresolvedConflicts.length > 0 && (
          <Card className="bg-white border border-[#D6C9FF]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#7B2CBF] font-semibold">
                <AlertTriangle className="h-5 w-5 text-[#7B2CBF]" /> Active Conflicts
              </CardTitle>
              <CardDescription className="text-gray-700">
                Detected issues that need attention
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {unresolvedConflicts.map((conflict) => (
                <div
                  key={conflict.id}
                  className="p-4 rounded-lg bg-white border border-[#D6C9FF]"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <Badge variant={getConflictColor(conflict.conflict_type) as any}>
                        {conflict.conflict_type}
                      </Badge>

                      <h3 className="font-semibold mt-2 text-black">
                        {conflict.description}
                      </h3>

                      {conflict.resolution_suggestion && (
                        <p className="text-sm text-gray-700 mt-2">
                          💡 {conflict.resolution_suggestion}
                        </p>
                      )}

                      {conflict.suggested_actions?.length > 0 && (
                        <ul className="list-disc ml-5 mt-2 text-sm text-gray-800">
                          {conflict.suggested_actions.map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <Button
                      onClick={() => {
                        handleResolve(conflict.id);
                        navigate(`/tasks/${conflict.task_id}`);
                      }}
                      size="sm"
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      <CheckCircle2 className="h-4 w-4 mr-2" /> Resolve
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* ===================== RESOLVED ===================== */}
        {resolvedConflicts.length > 0 && (
          <Card className="bg-green-100 border border-green-300">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-700 font-semibold">
                <CheckCircle2 className="h-5 w-5" /> Resolved Conflicts
              </CardTitle>
              <CardDescription className="text-gray-700">
                Conflicts that have been addressed
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-3">
              {resolvedConflicts.map((conflict) => (
                <div
                  key={conflict.id}
                  className="p-4 rounded-lg bg-green-200 border border-green-300"
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-700" />
                    <div>
                      <Badge variant="outline" className="border-green-700 text-green-700">
                        {conflict.conflict_type}
                      </Badge>

                      <p className="text-sm font-medium mt-1 text-black">
                        {conflict.description}
                      </p>

                      <p className="text-xs text-gray-700 mt-1">
                        Task: {conflict.task_id} • Resolved
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* ===================== EMPTY STATE ===================== */}
        {conflicts.length === 0 && !isLoading && (
          <Card className="bg-purple-100 border border-purple-300">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <CheckCircle2 className="h-16 w-16 text-green-600 mb-4" />
              <h3 className="text-xl font-semibold text-black mb-2">No Conflicts Detected</h3>
              <p className="text-gray-700 text-center">
                All tasks are conflict-free! Click “Run Detection” to recheck.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default Conflicts;
