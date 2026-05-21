import { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { HeartPulse, Activity, Droplets, Dumbbell } from 'lucide-react';
import api from '../lib/api';

export function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [step, setStep] = useState<'auth' | 'onboarding'>('auth');

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Onboarding states
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [weight, setWeight] = useState('70');
  const [height, setHeight] = useState('170');

  const login = useAuthStore(state => state.login);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const res = await api.post('/auth/login', { email, password });
        login(res.data.user, res.data.token);
      } else {
        if (step === 'auth') {
          setStep('onboarding');
          setLoading(false);
          return;
        } else {
          const res = await api.post('/auth/register', {
            name,
            email,
            password,
            gender,
            birth_date: '2000-01-01',
            weight_kg: parseInt(weight) || 70,
            height_cm: parseInt(height) || 170,
            calorie_target: 2000,
            water_target_ml: 2500,
          });
          login(res.data.user, res.data.token);
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Terjadi kesalahan, coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white to-slate-100 relative overflow-hidden font-sans">
      {/* Animated background blobs - Subtle green */}
      <div className="absolute top-[-15%] right-[-5%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[100px] animate-pulse"></div>
      <div className="absolute bottom-[-15%] left-[-5%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '2s' }}></div>
      
      <div className="w-full max-w-5xl bg-white/80 backdrop-blur-xl border border-white/60 rounded-[2rem] shadow-2xl flex flex-col md:flex-row overflow-hidden relative z-10 m-4 animate-in fade-in zoom-in-95 duration-500">
        
        {/* Left Side - Branding (Green Theme) */}
        <div className="md:w-1/2 p-12 hidden md:flex flex-col justify-between relative bg-gradient-to-br from-primary to-[#0f2805] overflow-hidden">
          {/* Abstract background shapes */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-black/10 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4"></div>

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-md border border-white/20">
                <HeartPulse size={32} className="text-white" />
              </div>
              <h1 className="text-3xl font-bold text-white tracking-tight">TrackingSehat</h1>
            </div>
            <p className="text-primary-foreground/90 text-lg max-w-sm leading-relaxed">
              Platform komprehensif untuk memantau nutrisi, hidrasi, dan aktivitas fisik Anda setiap hari.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 relative z-10 mt-12">
            <div className="bg-white/10 p-5 rounded-2xl border border-white/10 backdrop-blur-sm transition-transform hover:-translate-y-1 hover:bg-white/15 cursor-default group">
              <Activity className="text-white mb-3 group-hover:scale-110 transition-transform" size={28} />
              <h3 className="text-white font-medium">Aktivitas</h3>
              <p className="text-white/70 text-sm mt-1">Pantau pergerakan</p>
            </div>
            <div className="bg-white/10 p-5 rounded-2xl border border-white/10 backdrop-blur-sm transition-transform hover:-translate-y-1 hover:bg-white/15 cursor-default group">
              <Droplets className="text-white mb-3 group-hover:scale-110 transition-transform" size={28} />
              <h3 className="text-white font-medium">Hidrasi</h3>
              <p className="text-white/70 text-sm mt-1">Cukupi cairan</p>
            </div>
            <div className="bg-white/10 p-5 rounded-2xl border border-white/10 backdrop-blur-sm transition-transform hover:-translate-y-1 hover:bg-white/15 cursor-default group">
              <HeartPulse className="text-white mb-3 group-hover:scale-110 transition-transform" size={28} />
              <h3 className="text-white font-medium">Nutrisi</h3>
              <p className="text-white/70 text-sm mt-1">Jaga asupan</p>
            </div>
            <div className="bg-white/10 p-5 rounded-2xl border border-white/10 backdrop-blur-sm transition-transform hover:-translate-y-1 hover:bg-white/15 cursor-default group">
              <Dumbbell className="text-white mb-3 group-hover:scale-110 transition-transform" size={28} />
              <h3 className="text-white font-medium">Olahraga</h3>
              <p className="text-white/70 text-sm mt-1">Capai target</p>
            </div>
          </div>
        </div>

        {/* Right Side - Form (White Theme) */}
        <div className="md:w-1/2 p-8 md:p-12 flex flex-col justify-center bg-white">
          <div className="w-full max-w-sm mx-auto">
            {/* Mobile Header */}
            <div className="flex flex-col items-center mb-8 md:hidden">
              <div className="bg-primary/10 p-3 rounded-2xl mb-4">
                <HeartPulse size={32} className="text-primary" />
              </div>
              <h1 className="text-2xl font-bold text-foreground">TrackingSehat</h1>
            </div>

            <div className="mb-8">
              <h2 className="text-3xl font-bold text-foreground mb-2">
                {step === 'auth' ? (isLogin ? 'Selamat Datang' : 'Buat Akun') : 'Lengkapi Profil'}
              </h2>
              <p className="text-muted-foreground">
                {step === 'auth' 
                  ? (isLogin ? 'Masukkan kredensial Anda untuk melanjutkan.' : 'Mulai perjalanan sehat Anda hari ini.')
                  : 'Bantu kami menyesuaikan pengalaman Anda.'}
              </p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-sm animate-in slide-in-from-top-2">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {step === 'auth' ? (
                <div className="space-y-5 animate-in slide-in-from-left-4 duration-300">
                  {!isLogin && (
                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium text-foreground">Nama Lengkap</label>
                      <input
                        type="text"
                        required
                        className="w-full p-3.5 rounded-xl border border-input bg-white text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all placeholder:text-muted-foreground/50"
                        placeholder="John Doe"
                        value={name}
                        onChange={e => setName(e.target.value)}
                      />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-foreground">Email</label>
                    <input
                      type="email"
                      required
                      className="w-full p-3.5 rounded-xl border border-input bg-white text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all placeholder:text-muted-foreground/50"
                      placeholder="anda@email.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-foreground">Password</label>
                    <input
                      type="password"
                      required
                      className="w-full p-3.5 rounded-xl border border-input bg-white text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all placeholder:text-muted-foreground/50"
                      placeholder="••••••••"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-5 animate-in slide-in-from-right-4 duration-300">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-foreground">Jenis Kelamin</label>
                    <select
                      className="w-full p-3.5 rounded-xl border border-input bg-white text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all appearance-none"
                      value={gender}
                      onChange={e => setGender(e.target.value as 'male' | 'female')}
                    >
                      <option value="male">Pria</option>
                      <option value="female">Wanita</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium text-foreground">Berat (kg)</label>
                      <input
                        type="number"
                        required
                        className="w-full p-3.5 rounded-xl border border-input bg-white text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all placeholder:text-muted-foreground/50"
                        value={weight}
                        onChange={e => setWeight(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium text-foreground">Tinggi (cm)</label>
                      <input
                        type="number"
                        required
                        className="w-full p-3.5 rounded-xl border border-input bg-white text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all placeholder:text-muted-foreground/50"
                        value={height}
                        onChange={e => setHeight(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl p-3.5 transition-all mt-6 disabled:opacity-70 shadow-lg shadow-primary/25 flex items-center justify-center gap-2 hover:shadow-primary/40 active:scale-[0.98]"
              >
                {loading && <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                {loading ? 'Memproses...' : isLogin ? 'Masuk ke Dashboard' : (step === 'auth' ? 'Lanjutkan Profil' : 'Selesaikan Pendaftaran')}
              </button>
            </form>

            {step === 'auth' && (
              <div className="mt-8 text-center text-sm text-muted-foreground">
                {isLogin ? 'Belum bergabung? ' : 'Sudah memiliki akun? '}
                <button
                  onClick={() => { setIsLogin(!isLogin); setError(''); }}
                  className="text-primary font-semibold hover:text-primary/80 hover:underline transition-colors ml-1"
                >
                  {isLogin ? 'Buat akun sekarang' : 'Masuk ke akun Anda'}
                </button>
              </div>
            )}
            
            {step === 'onboarding' && (
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setStep('auth')}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Kembali ke Autentikasi
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

