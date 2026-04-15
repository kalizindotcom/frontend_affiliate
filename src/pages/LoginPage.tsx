import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Loader2, LockKeyhole, KeyRound, User, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/features/auth/auth-context';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, twoFactorEnabled } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;
    const target = (location.state as any)?.from || '/';
    navigate(target, { replace: true });
  }, [isAuthenticated, navigate, location.state]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await login({ username, password, otp });
    } catch (err: any) {
      setError(String(err?.message || err || 'Falha ao entrar'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/15 flex items-center justify-center mb-4">
            <Zap className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-2xl font-semibold text-foreground">Afiliados SSD</h1>
          <p className="text-sm text-muted-foreground mt-1">Entre para acessar o painel de controle</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-foreground">Usuário</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input value={username} onChange={(e) => setUsername(e.target.value)} className="pl-9" autoComplete="username" placeholder="seu usuário" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm text-foreground">Senha</label>
              <div className="relative">
                <LockKeyhole className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9" autoComplete="current-password" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm text-foreground">Código 2FA <span className="text-muted-foreground">(se ativo)</span></label>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input inputMode="numeric" placeholder={twoFactorEnabled ? 'Código ou backup code' : 'Só se 2FA estiver ativo'} value={otp} onChange={(e) => setOtp(e.target.value)} className="pl-9" autoComplete="one-time-code" />
              </div>
            </div>
            {error ? <div className="rounded-xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div> : null}
            <Button type="submit" className="w-full rounded-xl" disabled={submitting}>
              {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {submitting ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
