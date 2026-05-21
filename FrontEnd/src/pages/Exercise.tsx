import { useState } from 'react';
import { Activity, Flame, Clock, Plus, Trash2, Edit2 } from 'lucide-react';
import { type Exercise } from '../lib/db';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useAuthStore } from '../store/useAuthStore';
import api from '../lib/api';

const ACTIVITIES = [
  { id: 'walking', name: 'Jalan Santai', met: 3.5 },
  { id: 'running', name: 'Lari', met: 9.8 },
  { id: 'cycling', name: 'Bersepeda', met: 7.5 },
  { id: 'swimming', name: 'Berenang', met: 8.0 },
  { id: 'yoga', name: 'Yoga', met: 3.0 },
  { id: 'weightlifting', name: 'Angkat Beban', met: 6.0 },
];

export function ExercisePage() {
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);
  const today = format(new Date(), 'yyyy-MM-dd');
  const userWeightKg = user?.weight_kg || 70;

  const [selectedActivity, setSelectedActivity] = useState(ACTIVITIES[0].id);
  const [durationMin, setDurationMin] = useState('30');
  const [editingId, setEditingId] = useState<string | null>(null);

  const { data: exercises = [] } = useQuery({
    queryKey: ['exercises', today],
    queryFn: async () => {
      const res = await api.get(`/exercise?date=${today}`);
      return res.data as Exercise[];
    },
    enabled: !!user
  });

  const totalCaloriesBurned = exercises.reduce((sum, ex) => sum + ex.calories_burned, 0);
  const totalDuration = exercises.reduce((sum, ex) => sum + ex.duration_min, 0);

  const saveExerciseMutation = useMutation({
    mutationFn: async () => {
      const activity = ACTIVITIES.find(a => a.id === selectedActivity);
      if (!activity) return;
      const duration = parseInt(durationMin);
      if (isNaN(duration) || duration <= 0) return;
      const caloriesBurned = Math.round(activity.met * userWeightKg * (duration / 60));

      if (editingId) {
        // Backend tidak punya PUT untuk exercise, kita delete + recreate
        await api.delete(`/exercise/${editingId}`);
      }
      await api.post('/exercise', {
        log_date: today,
        activity_name: activity.name,
        met_value: activity.met,
        duration_min: duration,
        calories_burned: caloriesBurned,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_today'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_weekly'] });
      setDurationMin('30');
      setSelectedActivity(ACTIVITIES[0].id);
      setEditingId(null);
    }
  });

  const deleteExerciseMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/exercise/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_today'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_weekly'] });
    }
  });

  const handleEdit = (ex: Exercise) => {
    const act = ACTIVITIES.find(a => a.name === ex.activity_name);
    if (act) setSelectedActivity(act.id);
    setDurationMin(ex.duration_min.toString());
    setEditingId(ex.id);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setDurationMin('30');
    setSelectedActivity(ACTIVITIES[0].id);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      <div>
        <h1 className="text-3xl font-bold text-accent tracking-tight flex items-center gap-2">
          <Activity className="text-accent" /> Olahraga
        </h1>
        <p className="text-muted-foreground mt-1">Catat aktivitas fisik Anda dan kalori yang terbakar.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-card rounded-2xl p-5 border border-border shadow-sm flex flex-col justify-center items-center text-center">
          <Flame size={28} className="text-orange-500 mb-2" />
          <h3 className="text-sm font-medium text-muted-foreground">Kalori Terbakar</h3>
          <span className="text-2xl font-bold text-foreground mt-1">{totalCaloriesBurned} <span className="text-sm text-muted-foreground font-normal">kcal</span></span>
        </div>
        <div className="bg-card rounded-2xl p-5 border border-border shadow-sm flex flex-col justify-center items-center text-center">
          <Clock size={28} className="text-blue-500 mb-2" />
          <h3 className="text-sm font-medium text-muted-foreground">Total Waktu</h3>
          <span className="text-2xl font-bold text-foreground mt-1">{totalDuration} <span className="text-sm text-muted-foreground font-normal">mnt</span></span>
        </div>
      </div>

      {/* Add/Edit Exercise Form */}
      <div className={`bg-card rounded-2xl border p-5 shadow-sm transition-colors ${editingId ? 'border-accent' : 'border-border'}`}>
        <h3 className="font-semibold text-foreground mb-4">
          {editingId ? 'Ubah Aktivitas' : 'Catat Aktivitas Baru'}
        </h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">Pilih Aktivitas</label>
            <select className="w-full p-3 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-accent/50"
              value={selectedActivity} onChange={(e) => setSelectedActivity(e.target.value)}>
              {ACTIVITIES.map(a => (
                <option key={a.id} value={a.id}>{a.name} (MET: {a.met})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">Durasi (Menit)</label>
            <input type="number"
              className="w-full p-3 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-accent/50"
              value={durationMin} onChange={(e) => setDurationMin(e.target.value)} placeholder="Contoh: 30" />
          </div>
          <div className="flex gap-2">
            {editingId && (
              <button onClick={handleCancelEdit}
                className="w-1/3 bg-muted hover:bg-muted/80 text-foreground font-semibold rounded-xl p-3 flex items-center justify-center transition-colors">
                Batal
              </button>
            )}
            <button onClick={() => saveExerciseMutation.mutate()}
              disabled={!durationMin || parseInt(durationMin) <= 0 || saveExerciseMutation.isPending}
              className={`${editingId ? 'w-2/3' : 'w-full'} bg-accent hover:bg-accent/90 text-accent-foreground font-semibold rounded-xl p-3 flex items-center justify-center gap-2 disabled:opacity-50 transition-colors`}>
              {saveExerciseMutation.isPending ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : <><Plus size={20} /> Simpan Aktivitas</>}
            </button>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-2">
            *Kalori dihitung otomatis berdasarkan profil berat badan ({userWeightKg} kg).
          </p>
        </div>
      </div>

      {/* Today's Log */}
      {exercises.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">Riwayat Hari Ini</h3>
          {exercises.map(ex => (
            <div key={ex.id} className="flex flex-col sm:flex-row sm:justify-between sm:items-center bg-card p-4 rounded-xl border border-border gap-4 group">
              <div className="flex items-center gap-3">
                <div className="bg-accent/20 p-2 rounded-lg text-accent"><Activity size={20} /></div>
                <div>
                  <h4 className="font-medium text-foreground">{ex.activity_name}</h4>
                  <span className="text-xs text-muted-foreground">{ex.duration_min} menit</span>
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4">
                <div className="text-right">
                  <span className="font-bold text-orange-500">+{ex.calories_burned}</span>
                  <span className="text-xs text-muted-foreground block">kcal</span>
                </div>
                <div className="flex items-center gap-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleEdit(ex)}
                    className="p-2 text-muted-foreground hover:text-accent bg-muted/50 hover:bg-muted rounded-md transition-colors" title="Ubah">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => deleteExerciseMutation.mutate(ex.id)}
                    className="p-2 text-muted-foreground hover:text-destructive bg-muted/50 hover:bg-muted rounded-md transition-colors" title="Hapus">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
