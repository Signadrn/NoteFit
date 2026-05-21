import { useState } from 'react';
import { Droplet, Plus, Trash2, Edit2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useAuthStore } from '../store/useAuthStore';
import api from '../lib/api';

export function Hydration() {
  const user = useAuthStore(state => state.user);
  const queryClient = useQueryClient();
  const today = format(new Date(), 'yyyy-MM-dd');
  const targetMl = user?.water_target_ml || 2500;

  const { data: log } = useQuery({
    queryKey: ['hydration_log', today],
    queryFn: async () => {
      const res = await api.get(`/hydration?date=${today}`);
      const data = res.data;
      if (data && typeof data.entries === 'string') {
        data.entries = JSON.parse(data.entries);
      }
      return data || null;
    },
    enabled: !!user
  });

  const totalMl = log?.total_ml || 0;
  const entries: { time: string; ml: number }[] = log?.entries || [];
  const percentage = Math.min((totalMl / targetMl) * 100, 100);

  const addWaterMutation = useMutation({
    mutationFn: async (amountMl: number) => {
      await api.post('/hydration', { date: today, ml: amountMl });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hydration_log'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_today'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_weekly'] });
    }
  });

  const updateWaterMutation = useMutation({
    mutationFn: async ({ entryTime, newAmount }: { entryTime: string, newAmount: number }) => {
      if (!log) return;
      const entryToUpdate = entries.find(e => e.time === entryTime);
      if (!entryToUpdate) return;
      const diff = newAmount - entryToUpdate.ml;
      const newEntries = entries.map(e => e.time === entryTime ? { ...e, ml: newAmount } : e);
      // Simpan langsung via delete + recreate tidak efisien; kita pakai PUT khusus entry
      // Untuk simplicity, kita update keseluruhan log via endpoint
      await api.put(`/hydration/${log.id}`, {
        total_ml: Math.max(0, totalMl + diff),
        entries: newEntries
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hydration_log'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_today'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_weekly'] });
    }
  });

  const deleteWaterMutation = useMutation({
    mutationFn: async (entryTime: string) => {
      if (!log) return;
      const entryToDelete = entries.find(e => e.time === entryTime);
      if (!entryToDelete) return;
      const newEntries = entries.filter(e => e.time !== entryTime);
      await api.put(`/hydration/${log.id}`, {
        total_ml: Math.max(0, totalMl - entryToDelete.ml),
        entries: newEntries
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hydration_log'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_today'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_weekly'] });
    }
  });

  const handleEdit = (entryTime: string, currentAmount: number) => {
    const newVal = window.prompt('Ubah jumlah air (ml):', currentAmount.toString());
    if (newVal !== null) {
      const parsed = parseInt(newVal);
      if (!isNaN(parsed) && parsed > 0) {
        updateWaterMutation.mutate({ entryTime, newAmount: parsed });
      }
    }
  };

  const [customAmount, setCustomAmount] = useState('200');

  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div>
        <h1 className="text-3xl font-bold text-blue-600 tracking-tight flex items-center gap-2">
          <Droplet fill="currentColor" /> Hidrasi
        </h1>
        <p className="text-muted-foreground mt-1">Capai target minum air putih hari ini.</p>
      </div>

      {/* Progress Ring */}
      <div className="flex justify-center items-center py-8">
        <div className="relative flex items-center justify-center">
          <svg className="w-64 h-64 transform -rotate-90">
            <circle cx="128" cy="128" r={radius} stroke="currentColor" strokeWidth="20" fill="transparent" className="text-muted" />
            <circle cx="128" cy="128" r={radius} stroke="currentColor" strokeWidth="20" fill="transparent"
              strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
              strokeLinecap="round" className="text-blue-500 transition-all duration-1000 ease-out" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-5xl font-bold text-foreground">{totalMl}</span>
            <span className="text-sm text-muted-foreground font-medium mt-1">/ {targetMl} ml</span>
            <span className="text-xs text-blue-500 font-bold mt-2 bg-blue-50 px-2 py-1 rounded-full">
              {Math.round(percentage)}%
            </span>
          </div>
        </div>
      </div>

      {/* Quick Add Buttons */}
      <div className="grid grid-cols-3 gap-4">
        {[250, 500, 1000].map(amount => (
          <button key={amount} onClick={() => addWaterMutation.mutate(amount)}
            className="flex flex-col items-center justify-center p-4 bg-card border border-border rounded-2xl hover:border-blue-500 hover:bg-blue-50 transition-all active:scale-95">
            <Droplet size={24} className="text-blue-500 mb-2" />
            <span className="font-bold text-foreground">+{amount}</span>
            <span className="text-xs text-muted-foreground">ml</span>
          </button>
        ))}
      </div>

      {/* Custom Add */}
      <div className="bg-card border border-border p-4 rounded-2xl flex items-center gap-4">
        <div className="flex-1 flex items-center gap-2">
          <input type="number" value={customAmount} onChange={(e) => setCustomAmount(e.target.value)}
            className="w-full text-lg font-semibold bg-transparent border-none focus:outline-none focus:ring-0 text-foreground" />
          <span className="text-muted-foreground">ml</span>
        </div>
        <button onClick={() => { const val = parseInt(customAmount); if (val > 0) addWaterMutation.mutate(val); }}
          disabled={!customAmount || parseInt(customAmount) <= 0}
          className="bg-blue-500 hover:bg-blue-600 text-white rounded-xl p-3 flex items-center justify-center disabled:opacity-50 transition-colors">
          <Plus size={20} />
        </button>
      </div>

      {/* History Log */}
      {entries.length > 0 && (
        <div className="mt-8">
          <h3 className="text-sm font-medium text-muted-foreground mb-4">Riwayat Hari Ini</h3>
          <div className="space-y-3">
            {[...entries].reverse().map((entry, idx) => (
              <div key={idx} className="flex justify-between items-center bg-card p-3 rounded-xl border border-border group">
                <span className="text-sm text-muted-foreground">{format(new Date(entry.time), 'HH:mm')}</span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-blue-600 mr-2">+{entry.ml} ml</span>
                  <button onClick={() => handleEdit(entry.time, entry.ml)}
                    className="p-1 text-muted-foreground hover:text-blue-500 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100" title="Ubah">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => deleteWaterMutation.mutate(entry.time)}
                    className="p-1 text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100" title="Hapus">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
