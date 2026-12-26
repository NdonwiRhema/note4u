import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { AuthFormCard } from '@/features/auth/components/AuthFormCard';
import { ROUTES } from '@/lib/constants/routes';

interface LocationState {
  from?: string;
}

export function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const returnTo = (location.state as LocationState | null)?.from ?? ROUTES.create;

  useEffect(() => {
    if (!loading && user) {
      navigate(returnTo, { replace: true });
    }
  }, [user, loading, navigate, returnTo]);

  return (
    <section className="flex min-h-[calc(100svh-8rem)] items-center justify-center px-4 py-12 sm:px-6">
      <AuthFormCard onSuccess={() => navigate(returnTo, { replace: true })} />
    </section>
  );
}
