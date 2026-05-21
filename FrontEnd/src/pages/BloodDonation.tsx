import { useState } from 'react';
import { HeartPulse, CalendarPlus, MapPin, Droplet, Clock, Trash2, Edit2 } from 'lucide-react';
import { type BloodDonation } from '../lib/db';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, addDays, differenceInDays, isPast } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import { useAuthStore } from '../store/useAuthStore';
import api from '../lib/api';

export function BloodDonationPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);

  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [location, setLocation] = useState('');
  const [bloodType, setBloodType] = useState('O+');
  const [editingId, setEditingId] = useState<string | null>(null);

  const { data: donations = [] } = useQuery({
    queryKey: ['blood_donations'],
    queryFn: async () => {
      const res = await api.get('/donation');
      return res.data as BloodDonation[];
    },
    enabled: !!user
  });

  const latestDonation = donations[0] || null;
  let nextEligibleDate = null;
  let daysUntilEligible = 0;
  let isEligible = true;

  if (latestDonation) {
    const intervalDays = 60;
    nextEligibleDate = addDays(new Date(latestDonation.donation_date), intervalDays);
    isEligible = isPast(nextEligibleDate);
    if (!isEligible) {
      daysUntilEligible = differenceInDays(nextEligibleDate, new Date());
    }
  }

  const saveDonationMutation = useMutation({
    mutationFn: async () => {
      if (!location || !date) return;
      const intervalDays = 60;
      const calculatedNext = format(addDays(new Date(date), intervalDays), 'yyyy-MM-dd');

      if (editingId) {
        await api.delete(`/donation/${editingId}`);
      }
      await api.post('/donation', {
        donation_date: date,
        location_name: location,
        blood_type: bloodType,
        volume_ml: 350,
        next_eligible_date: calculatedNext,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blood_donations'] });
      setLocation('');
      setDate(format(new Date(), 'yyyy-MM-dd'));
      setEditingId(null);
    }
  });

  const deleteDonationMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/donation/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['blood_donations'] })
  });

  const handleEdit = (don: BloodDonation) => {
    setDate(don.donation_date);
    setLocation(don.location_name);
    setBloodType(don.blood_type);
    setEditingId(don.id);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setDate(format(new Date(), 'yyyy-MM-dd'));
    setLocation('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      <div>
        <h1 className="text-3xl font-bold text-destructive tracking-tight flex items-center gap-2">
          <HeartPulse className="text-destructive" /> Donor Darah
        </h1>
        <p className="text-muted-foreground mt-1">Pantau jadwal dan riwayat donor darah Anda.</p>
      </div>

      {/* Status Card */}
      <div className={`rounded-2xl p-6 border shadow-sm ${isEligible ? 'bg-red-50 border-red-200' : 'bg-card border-border'}`}>
        <div className="flex justify-between items-start">
          <div>
            <h3 className={`text-sm font-semibold mb-1 ${isEligible ? 'text-red-700' : 'text-muted-foreground'}`}>Status Kelayakan</h3>
            {isEligible ? (
              <div>
                <span className="text-3xl font-bold text-destructive block">Bisa Donor!</span>
                <p className="text-sm text-red-600 mt-2">Anda sudah memenuhi syarat waktu untuk donor darah kembali.</p>
              </div>
            ) : (
              <div>
                <span className="text-3xl font-bold text-foreground block">{daysUntilEligible} <span className="text-xl font-normal text-muted-foreground">hari lagi</span></span>
                {nextEligibleDate && (
                  <p className="text-sm text-muted-foreground mt-2 flex items-center gap-1">
                    <Clock size={14} /> Tersedia pada: <span className="font-medium text-foreground">{format(nextEligibleDate, 'dd MMM yyyy', { locale: localeId })}</span>
                  </p>
                )}
              </div>
            )}
          </div>
          <div className={`p-3 rounded-full ${isEligible ? 'bg-red-200 text-red-700' : 'bg-muted text-muted-foreground'}`}>
            <HeartPulse size={32} />
          </div>
        </div>
      </div>

      {/* Add/Edit Record Form */}
      <div className={`bg-card rounded-2xl border p-5 shadow-sm transition-colors ${editingId ? 'border-destructive' : 'border-border'}`}>
        <h3 className="font-semibold text-foreground mb-4">
          {editingId ? 'Ubah Riwayat Donor' : 'Catat Riwayat Donor Baru'}
        </h3>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">Tanggal</label>
              <div className="relative">
                <CalendarPlus size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input type="date"
                  className="w-full pl-10 p-3 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-destructive/50"
                  value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">Golongan</label>
              <div className="relative">
                <Droplet size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <select
                  className="w-full pl-10 p-3 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-destructive/50"
                  value={bloodType} onChange={(e) => setBloodType(e.target.value)}>
                  {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(bt => (
                    <option key={bt} value={bt}>{bt}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">Lokasi (PMI/UTD)</label>
            <div className="relative">
              <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input type="text"
                className="w-full pl-10 p-3 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-destructive/50"
                value={location} onChange={(e) => setLocation(e.target.value)} placeholder="mis. UTD PMI DKI Jakarta" />
            </div>
          </div>
          <div className="flex gap-2">
            {editingId && (
              <button onClick={handleCancelEdit}
                className="w-1/3 bg-muted hover:bg-muted/80 text-foreground font-semibold rounded-xl p-3 flex items-center justify-center transition-colors">
                Batal
              </button>
            )}
            <button onClick={() => saveDonationMutation.mutate()} disabled={!location || !date || saveDonationMutation.isPending}
              className={`${editingId ? 'w-2/3' : 'w-full'} bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold rounded-xl p-3 flex items-center justify-center gap-2 disabled:opacity-50 transition-colors`}>
              {saveDonationMutation.isPending ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Riwayat'}
            </button>
          </div>
        </div>
      </div>

      {/* History Timeline */}
      {donations.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Riwayat Donor Darah</h3>
          <div className="relative pl-4 space-y-6 before:absolute before:inset-0 before:ml-[23px] before:w-0.5 before:-translate-x-px before:bg-border md:before:mx-auto md:before:translate-x-0">
            {donations.map((don) => (
              <div key={don.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                <div className="flex items-center justify-center w-4 h-4 rounded-full border-2 border-background bg-destructive shadow shrink-0 z-10 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2"></div>
                <div className="w-[calc(100%-2.5rem)] md:w-[calc(50%-2.5rem)] bg-card p-4 rounded-xl border border-border shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline">
                    <h4 className="font-bold text-foreground">{don.location_name}</h4>
                    <time className="text-xs font-medium text-muted-foreground uppercase">{format(new Date(don.donation_date), 'dd MMM yyyy', { locale: localeId })}</time>
                  </div>
                  <div className="mt-2 flex justify-between items-end">
                    <div className="text-sm text-muted-foreground flex gap-4">
                      <span className="flex items-center gap-1"><Droplet size={14} className="text-destructive" /> {don.blood_type}</span>
                      <span className="flex items-center gap-1"><HeartPulse size={14} className="text-destructive" /> {don.volume_ml} ml</span>
                    </div>
                    <div className="flex items-center gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleEdit(don)}
                        className="p-1.5 text-muted-foreground hover:text-destructive bg-muted/50 hover:bg-muted rounded-md transition-colors" title="Ubah">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => deleteDonationMutation.mutate(don.id)}
                        className="p-1.5 text-muted-foreground hover:text-destructive bg-muted/50 hover:bg-muted rounded-md transition-colors" title="Hapus">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
