import { useLocation } from "react-router-dom";

export default function NotFound() {
  const location = useLocation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-primary/50">404</h1>
        <p className="mt-3 text-xl text-foreground">Página não encontrada</p>
        <p className="mt-2 text-sm text-muted-foreground">{location.pathname}</p>
        <a href="/" className="mt-6 inline-block rounded-xl bg-primary/10 px-5 py-2.5 text-sm font-medium text-primary hover:bg-primary/20 transition-colors">Voltar ao início</a>
      </div>
    </div>
  );
}
