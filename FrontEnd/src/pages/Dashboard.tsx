import { useMemo } from 'react';
import { Activity, Droplets, Utensils, HeartPulse, ChevronRight, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { format, subDays, differenceInDays, isPast, addDays } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import { useAuthStore } from '../store/useAuthStore';
import api from '../lib/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend
} from 'recharts';

export function Dashboard() {
  const user = useAuthStore(state => state.user);
  const todayDate = new Date();
  const today = format(todayDate, 'yyyy-MM-dd');
  const sevenDaysAgo = format(subDays(todayDate, 6), 'yyyy-MM-dd');
  const tomorrow = format(addDays(todayDate, 1), 'yyyy-MM-dd');

  // --- Today Summary ---
  const { data: todaySummary } = useQuery({
    queryKey: ['dashboard_today', today],
    queryFn: async () => {
      const res = await api.get(`/dashboard?date=${today}`);
      return res.data;
    },
    enabled: !!user,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  // --- Weekly Data ---
  const { data: weeklyData } = useQuery({
    queryKey: ['dashboard_weekly'],
    queryFn: async () => {
      const res = await api.get(`/dashboard/weekly?from=${sevenDaysAgo}&to=${tomorrow}`);
      return res.data;
    },
    enabled: !!user,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const caloriesIn = todaySummary?.calories_consumed || 0;
  const calorieTarget = todaySummary?.user?.calorie_target || 2000;
  const waterMl = todaySummary?.water_consumed_ml || 0;
  const waterTarget = todaySummary?.user?.water_target_ml || 2500;
  const waterLiters = (waterMl / 1000).toFixed(1);
  const waterPercentage = Math.min((waterMl / waterTarget) * 100, 100);
  const caloriesOut = todaySummary?.calories_burned || 0;
  const lastDonation = todaySummary?.last_donation || null;

  let bloodStatus = 'Belum Ada Data';
  let bloodSubtext = 'Mulai catat riwayat donor';
  if (lastDonation) {
    const nextEligibleDate = addDays(new Date(lastDonation.donation_date), 60);
    if (isPast(nextEligibleDate)) {
      bloodStatus = 'Bisa Donor';
      bloodSubtext = 'Anda memenuhi syarat';
    } else {
      const daysLeft = differenceInDays(nextEligibleDate, todayDate);
      bloodStatus = 'Belum Bisa';
      bloodSubtext = `${daysLeft} hari lagi`;
    }
  }

  // --- Chart Data Transformation ---
  const chartData = useMemo(() => {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const date = subDays(todayDate, i);
      const dateStr = format(date, 'yyyy-MM-dd');

      const nutritionRow = weeklyData?.nutritionLogs?.find((n: any) => n.log_date === dateStr);
      const hydrationRow = weeklyData?.hydrationLogs?.find((h: any) => h.log_date === dateStr);
      const exerciseRow = weeklyData?.exerciseLogs?.find((e: any) => e.log_date === dateStr);

      data.push({
        name: format(date, 'EEE', { locale: localeId }),
        fullDate: format(date, 'dd MMM yyyy', { locale: localeId }),
        calsIn: Number(nutritionRow?.total_calories || 0),
        calsOut: Number(exerciseRow?.total_calories_burned || 0),
        water: Number(hydrationRow?.total_ml || 0),
      });
    }
    return data;
  }, [weeklyData, todayDate]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div>
        <h1 className="text-3xl font-bold text-primary tracking-tight">Halo, {user?.name || 'Pengguna'}!</h1>
        <p className="text-muted-foreground mt-2">Berikut adalah ringkasan kesehatan Anda hari ini.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Nutrisi */}
        <div className="bg-card rounded-2xl p-6 border border-border shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
              <Utensils size={20} />
            </div>
            <Link to="/nutrition" className="text-muted-foreground hover:text-foreground"><ChevronRight size={20} /></Link>
          </div>
          <h3 className="text-muted-foreground font-medium text-sm">Kalori Masuk</h3>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-foreground">{caloriesIn}</span>
            <span className="text-sm text-muted-foreground">/ {calorieTarget.toLocaleString()} kcal</span>
          </div>
          <div className="w-full bg-secondary h-2 rounded-full mt-4 overflow-hidden">
            <div className="bg-orange-500 h-full rounded-full transition-all duration-1000" style={{ width: `${Math.min((caloriesIn / calorieTarget) * 100, 100)}%` }} />
          </div>
        </div>

        {/* Hidrasi */}
        <div className="bg-card rounded-2xl p-6 border border-border shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
              <Droplets size={20} />
            </div>
            <Link to="/hydration" className="text-muted-foreground hover:text-foreground"><ChevronRight size={20} /></Link>
          </div>
          <h3 className="text-muted-foreground font-medium text-sm">Air Minum</h3>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-foreground">{waterLiters}</span>
            <span className="text-sm text-muted-foreground">/ {(waterTarget / 1000).toFixed(1)} L</span>
          </div>
          <div className="w-full bg-secondary h-2 rounded-full mt-4 overflow-hidden">
            <div className="bg-blue-500 h-full rounded-full transition-all duration-1000" style={{ width: `${waterPercentage}%` }} />
          </div>
        </div>

        {/* Olahraga */}
        <div className="bg-card rounded-2xl p-6 border border-border shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center text-primary">
              <Activity size={20} />
            </div>
            <Link to="/exercise" className="text-muted-foreground hover:text-foreground"><ChevronRight size={20} /></Link>
          </div>
          <h3 className="text-muted-foreground font-medium text-sm">Kalori Terbakar</h3>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-foreground">{caloriesOut}</span>
            <span className="text-sm text-muted-foreground">kcal</span>
          </div>
        </div>

        {/* Donor Darah */}
        <div className="bg-card rounded-2xl p-6 border border-border shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center text-destructive">
              <HeartPulse size={20} />
            </div>
            <Link to="/donation" className="text-muted-foreground hover:text-foreground"><ChevronRight size={20} /></Link>
          </div>
          <h3 className="text-muted-foreground font-medium text-sm">Status Donor</h3>
          <div className="mt-1">
            <span className={`text-2xl font-bold ${bloodStatus === 'Bisa Donor' ? 'text-destructive' : 'text-foreground'}`}>
              {bloodStatus}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-2">{bloodSubtext}</p>
        </div>
      </div>

      {/* Weekly Charts */}
      <div className="mt-8 space-y-6">
        <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
          <TrendingUp className="text-primary" /> Tren 7 Hari Terakhir
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Calorie Trend */}
          <div className="bg-card rounded-2xl p-6 border border-border shadow-sm">
            <h3 className="text-sm font-semibold text-muted-foreground mb-6">Kalori Masuk vs Terbakar</h3>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    labelStyle={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px' }}
                    labelFormatter={(label, payload) => payload?.[0]?.payload?.fullDate || label}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', marginTop: '10px' }} />
                  <Line type="monotone" name="Kalori Masuk" dataKey="calsIn" stroke="#f97316" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" name="Kalori Terbakar" dataKey="calsOut" stroke="#22c55e" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Hydration Trend */}
          <div className="bg-card rounded-2xl p-6 border border-border shadow-sm">
            <h3 className="text-sm font-semibold text-muted-foreground mb-6">Konsumsi Air Minum (ml)</h3>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                  <Tooltip
                    cursor={{ fill: '#f3f4f6' }}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    labelFormatter={(label, payload) => payload?.[0]?.payload?.fullDate || label}
                  />
                  <Bar name="Air (ml)" dataKey="water" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
