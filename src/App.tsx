import { useEffect, useState } from 'react';
import { backend } from './lib';
import type { Profile, User } from './lib/types';
import AuthScreen from './components/AuthScreen';
import Onboarding from './components/Onboarding';
import MainApp from './components/MainApp';
import { Spinner } from './components/ui';

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    backend.getUser().then(setUser).catch(() => setUser(null));
    return backend.onAuthChange(setUser);
  }, []);

  useEffect(() => {
    setProfile(null);
    setError(null);
    if (!user) return;
    backend.getProfile().then(setProfile).catch((e: Error) => setError(e.message));
  }, [user]);

  if (user === undefined) return <Spinner label="Loading" />;
  if (!user) return <AuthScreen />;
  if (error) {
    return (
      <div className="mx-auto grid min-h-dvh max-w-md place-content-center gap-4 p-6 text-center">
        <p className="text-lg font-semibold">Something went wrong loading your account.</p>
        <p className="text-slate-500">{error}</p>
        <button className="btn-primary" onClick={() => location.reload()}>Try again</button>
      </div>
    );
  }
  if (!profile) return <Spinner label="Loading your goals" />;
  if (!profile.onboarded) return <Onboarding onDone={() => setProfile({ ...profile, onboarded: true })} />;
  return <MainApp user={user} profile={profile} onProfileChange={setProfile} />;
}
