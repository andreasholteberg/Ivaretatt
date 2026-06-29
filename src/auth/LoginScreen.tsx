import { useState, type FormEvent } from "react";
import { Heart, KeyRound, Mail, ShieldAlert } from "lucide-react";
import { useAuth } from "./AuthContext";

export function LoginScreen() {
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handlePasswordLogin = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    try {
      await auth.signInWithPassword(email.trim(), password);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Innloggingen mislyktes.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleMagicLink = async () => {
    if (!email.trim()) {
      setMessage("Skriv inn e-postadressen først.");
      return;
    }
    setSubmitting(true);
    setMessage("");
    try {
      await auth.sendMagicLink(email.trim());
      setMessage("Innloggingslenke er sendt. Sjekk e-posten din.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Lenken kunne ikke sendes.");
    } finally {
      setSubmitting(false);
    }
  };

  if (auth.status === "loading") {
    return <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">Kontrollerer innlogging…</div>;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-slate-200 bg-white p-7 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-500 text-white"><Heart className="h-6 w-6 fill-white" /></div>
          <div><h1 className="font-display text-xl font-black text-slate-800">Ivaretatt</h1><p className="text-xs text-slate-400">Privat testmiljø</p></div>
        </div>

        {auth.status === "misconfigured" ? (
          <div role="alert" className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <div><strong className="block">Supabase er ikke konfigurert.</strong><p className="mt-1 text-xs">Sett `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` og storage-API før produksjonsmodus kan brukes.</p></div>
          </div>
        ) : (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <label className="block space-y-1.5 text-xs font-semibold text-slate-600">
              E-post
              <div className="relative"><Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 focus:border-indigo-500 focus:outline-hidden" /></div>
            </label>
            <label className="block space-y-1.5 text-xs font-semibold text-slate-600">
              Passord
              <div className="relative"><KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 focus:border-indigo-500 focus:outline-hidden" /></div>
            </label>
            {message && <p role="status" className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{message}</p>}
            <button type="submit" disabled={submitting} className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">Logg inn</button>
            <button type="button" onClick={handleMagicLink} disabled={submitting} className="w-full rounded-xl border border-indigo-200 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50">Send innloggingslenke</button>
          </form>
        )}
      </div>
    </main>
  );
}
