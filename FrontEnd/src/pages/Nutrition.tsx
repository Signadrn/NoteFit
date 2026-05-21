import { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { type NutritionLogItem } from '../lib/db';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useAuthStore } from '../store/useAuthStore';
import api from '../lib/api';

const COMMON_FOODS = [
  { id: 'custom', name: '-- Input Manual (Kustom) --', calories: 0 },
  { id: 'nasi_putih', name: 'Nasi Putih (1 porsi / 100g)', calories: 130 },
  { id: 'nasi_goreng', name: 'Nasi Goreng (1 porsi)', calories: 300 },
  { id: 'mie_goreng', name: 'Mie Instan Goreng (1 bungkus)', calories: 380 },
  { id: 'ayam_goreng', name: 'Ayam Goreng (1 potong)', calories: 260 },
  { id: 'telur_ceplok', name: 'Telur Ceplok (1 butir)', calories: 90 },
  { id: 'telur_rebus', name: 'Telur Rebus (1 butir)', calories: 78 },
  { id: 'tempe_goreng', name: 'Tempe Goreng (1 potong)', calories: 34 },
  { id: 'tahu_goreng', name: 'Tahu Goreng (1 potong)', calories: 35 },
  { id: 'roti_gandum', name: 'Roti Gandum (1 lembar)', calories: 75 },
  { id: 'susu_sapi', name: 'Susu Sapi (1 gelas / 200ml)', calories: 120 },
  { id: 'pisang', name: 'Pisang (1 buah sedang)', calories: 89 },
  { id: 'apel', name: 'Apel (1 buah sedang)', calories: 52 },
];

export function Nutrition() {
  const user = useAuthStore(state => state.user);
  const [activeMeal, setActiveMeal] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('breakfast');
  const [isAdding, setIsAdding] = useState(false);

  const today = format(new Date(), 'yyyy-MM-dd');
  const queryClient = useQueryClient();

  // Fetch today's logs via API
  const { data: nutritionData } = useQuery({
    queryKey: ['nutrition_logs', today],
    queryFn: async () => {
      const res = await api.get(`/nutrition/logs?date=${today}`);
      return res.data as { logs: any[], items: NutritionLogItem[] };
    },
    enabled: !!user
  });

  const logs = nutritionData?.logs || [];
  const logItems = nutritionData?.items || [];

  const getMealItems = (mealType: string) => {
    const mealLog = logs.find((l: any) => l.meal_type === mealType);
    if (!mealLog) return [];
    return logItems.filter(item => item.nutrition_log_id === mealLog.id);
  };

  const calculateMealCalories = (mealType: string) => {
    return getMealItems(mealType).reduce((sum, item) => sum + item.calories, 0);
  };

  const totalCalories = logs.reduce((sum: number, log: any) => sum + log.total_calories, 0);
  const calorieTarget = user?.calorie_target || 2000;

  // Add Item Form State
  const [selectedFoodId, setSelectedFoodId] = useState('custom');
  const [foodName, setFoodName] = useState('');
  const [calories, setCalories] = useState('');

  useEffect(() => {
    if (selectedFoodId !== 'custom') {
      const food = COMMON_FOODS.find(f => f.id === selectedFoodId);
      if (food) {
        setFoodName(food.name);
        setCalories(food.calories.toString());
      }
    } else {
      setFoodName('');
      setCalories('');
    }
  }, [selectedFoodId]);

  const addFoodMutation = useMutation({
    mutationFn: async () => {
      let mealLog = logs.find((l: any) => l.meal_type === activeMeal);
      const parsedCalories = parseInt(calories) || 0;

      if (!mealLog) {
        const res = await api.post('/nutrition/logs', {
          log_date: today,
          meal_type: activeMeal,
          total_calories: parsedCalories,
        });
        mealLog = res.data;
      }

      await api.post('/nutrition/log-items', {
        nutrition_log_id: mealLog.id,
        food_item_id: selectedFoodId,
        food_name: foodName,
        quantity_g: 100,
        calories: parsedCalories,
      });

      // Update total kalori log
      await api.put(`/nutrition/logs/${mealLog.id}`, {
        total_calories: mealLog.total_calories + parsedCalories,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nutrition_logs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_today'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_weekly'] });
      setIsAdding(false);
      setFoodName('');
      setCalories('');
      setSelectedFoodId('custom');
    }
  });

  const updateFoodMutation = useMutation({
    mutationFn: async ({ item, newCalories }: { item: NutritionLogItem, newCalories: number }) => {
      await api.put(`/nutrition/log-items/${item.id}`, { calories: newCalories });
      const mealLog = logs.find((l: any) => l.id === item.nutrition_log_id);
      if (mealLog) {
        const diff = newCalories - item.calories;
        await api.put(`/nutrition/logs/${mealLog.id}`, {
          total_calories: Math.max(0, mealLog.total_calories + diff),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nutrition_logs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_today'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_weekly'] });
    },
  });

  const deleteFoodMutation = useMutation({
    mutationFn: async (item: NutritionLogItem) => {
      await api.delete(`/nutrition/log-items/${item.id}`);
      const mealLog = logs.find((l: any) => l.id === item.nutrition_log_id);
      if (mealLog) {
        await api.put(`/nutrition/logs/${mealLog.id}`, {
          total_calories: Math.max(0, mealLog.total_calories - item.calories),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nutrition_logs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_today'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_weekly'] });
    },
  });

  const handleEdit = (item: NutritionLogItem) => {
    const newVal = window.prompt(`Ubah kalori untuk ${item.food_name}:`, item.calories.toString());
    if (newVal !== null) {
      const parsed = parseInt(newVal);
      if (!isNaN(parsed) && parsed >= 0) {
        updateFoodMutation.mutate({ item, newCalories: parsed });
      }
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      <div>
        <h1 className="text-3xl font-bold text-primary tracking-tight">Nutrisi Hari Ini</h1>
        <p className="text-muted-foreground mt-1">Lacak asupan kalori dan makro Anda.</p>
      </div>

      {/* Summary Card */}
      <div className="bg-card rounded-2xl p-6 border border-border shadow-sm">
        <h3 className="text-sm font-medium text-muted-foreground mb-4">Total Konsumsi Kalori</h3>
        <div className="flex items-end gap-2">
          <span className="text-4xl font-bold text-foreground">{totalCalories}</span>
          <span className="text-lg text-muted-foreground mb-1">/ {calorieTarget.toLocaleString()} kcal</span>
        </div>
        <div className="w-full bg-secondary h-3 rounded-full mt-4 overflow-hidden">
          <div className="bg-orange-500 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min((totalCalories / calorieTarget) * 100, 100)}%` }} />
        </div>
      </div>

      {/* Meals List */}
      <div className="space-y-4">
        {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map(meal => {
          const mealNameId = {
            breakfast: 'Sarapan',
            lunch: 'Makan Siang',
            dinner: 'Makan Malam',
            snack: 'Cemilan'
          };
          const mealItems = getMealItems(meal);
          const mealCals = calculateMealCalories(meal);

          return (
            <div key={meal} className="bg-card rounded-2xl border border-border overflow-hidden">
              <div className="p-4 bg-muted/30 flex justify-between items-center border-b border-border">
                <h3 className="font-semibold text-foreground">{mealNameId[meal]}</h3>
                <span className="text-sm font-medium text-muted-foreground">{mealCals} kcal</span>
              </div>
              <div className="p-4 space-y-3">
                {mealItems.length > 0 ? (
                  mealItems.map(item => (
                    <div key={item.id} className="flex justify-between items-center text-sm group">
                      <span className="text-foreground">{item.food_name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground mr-2">{item.calories} kcal</span>
                        <button
                          onClick={() => handleEdit(item)}
                          className="p-1 text-muted-foreground hover:text-blue-500 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Ubah Kalori"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => deleteFoodMutation.mutate(item)}
                          className="p-1 text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Hapus"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground italic">Belum ada makanan yang dicatat.</p>
                )}

                {isAdding && activeMeal === meal ? (
                  <div className="mt-4 p-4 border border-border rounded-xl bg-background space-y-3">
                    <select
                      className="w-full p-2 text-sm rounded-md border border-input bg-background"
                      value={selectedFoodId}
                      onChange={(e) => setSelectedFoodId(e.target.value)}
                    >
                      {COMMON_FOODS.map(f => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>

                    {selectedFoodId === 'custom' && (
                      <input
                        type="text"
                        placeholder="Nama makanan (mis: Nasi Padang)"
                        className="w-full p-2 text-sm rounded-md border border-input bg-background"
                        value={foodName}
                        onChange={(e) => setFoodName(e.target.value)}
                      />
                    )}

                    <input
                      type="number"
                      placeholder="Kalori"
                      className="w-full p-2 text-sm rounded-md border border-input bg-background"
                      value={calories}
                      onChange={(e) => setCalories(e.target.value)}
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => setIsAdding(false)}
                        className="px-4 py-2 text-sm rounded-md hover:bg-muted text-muted-foreground"
                      >
                        Batal
                      </button>
                      <button
                        onClick={() => addFoodMutation.mutate()}
                        disabled={!foodName || !calories || addFoodMutation.isPending}
                        className="px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                      >
                        {addFoodMutation.isPending ? 'Menyimpan...' : 'Simpan'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setActiveMeal(meal);
                      setIsAdding(true);
                      setFoodName('');
                      setCalories('');
                      setSelectedFoodId('custom');
                    }}
                    className="w-full mt-2 flex items-center justify-center gap-2 py-2 border border-dashed border-border rounded-xl text-sm text-muted-foreground hover:text-primary hover:border-primary transition-colors"
                  >
                    <Plus size={16} /> Tambah Makanan
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
