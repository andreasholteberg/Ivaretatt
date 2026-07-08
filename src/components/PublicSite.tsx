import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Heart,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { LoginScreen } from "../auth/LoginScreen";
import heroImage from "../assets/public-hero.png";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";

type PublicView = "home" | "privacy" | "login";

const companyLine = "Holteberg Kontinuum · org.nr 837 924 782 · Søgne";
const contactEmail = "David@ivaretatt.work";
const companySite = "kontinuum.work";

const valueCards = [
  {
    title: "Minnene kommer i tide",
    text: "Ivaretatt samler bursdager, jubileer og egne merkedager i en rolig oversikt, og varsler lederen før det blir siste liten.",
    icon: CalendarCheck,
  },
  {
    title: "Bygd med måtehold",
    text: "Appen er laget for små arbeidsplasser som trenger en enkel støtte, ikke enda et tungt HR-system.",
    icon: ShieldCheck,
  },
  {
    title: "Mer personlig oppfølging",
    text: "Hilsener, kake, blomster og små markeringer blir lettere å følge opp, uten at noen må holde alt i hodet.",
    icon: Sparkles,
  },
];

function readViewFromHash(): PublicView {
  const hash = window.location.hash.replace("#", "").toLowerCase();
  if (hash === "personvern") return "privacy";
  if (hash === "login") return "login";
  return "home";
}

interface PublicNavigationProps {
  currentView: PublicView;
  onNavigate: (view: PublicView) => void;
}

function PublicNavigation({ currentView, onNavigate }: PublicNavigationProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/70 bg-slate-50/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          id="public-nav-home"
          onClick={() => onNavigate("home")}
          className="flex items-center gap-2.5 text-left"
          aria-label="Gå til forsiden"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-500 text-white shadow-sm">
            <Heart className="h-5 w-5 fill-white" />
          </span>
          <span>
            <span className="block font-display text-lg font-black leading-none text-slate-800">Ivaretatt</span>
            <span className="mt-0.5 block text-[10px] font-medium text-slate-500">Husk de som betyr noe</span>
          </span>
        </button>

        <nav className="flex items-center gap-2">
          <button
            type="button"
            id="public-nav-privacy"
            onClick={() => onNavigate("privacy")}
            className={`hidden rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:inline-flex ${
              currentView === "privacy"
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-white hover:text-slate-800"
            }`}
          >
            Personvern
          </button>
          <Button id="public-nav-login" variant="primary" onClick={() => onNavigate("login")} className="px-4">
            <LockKeyhole className="h-4 w-4" />
            Logg inn
          </Button>
        </nav>
      </div>
    </header>
  );
}

function PublicFooter({ onNavigate }: { onNavigate: (view: PublicView) => void }) {
  return (
    <footer className="border-t border-slate-150 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-xs text-slate-500 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-semibold text-slate-700">{companyLine}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a className="hover:text-indigo-700" href={`mailto:${contactEmail}`}>{contactEmail}</a>
            <a className="hover:text-indigo-700" href={`https://${companySite}`}>{companySite}</a>
            <button type="button" onClick={() => onNavigate("privacy")} className="font-semibold text-indigo-700 hover:text-indigo-800">
              Personvern
            </button>
          </div>
        </div>
        <p className="max-w-3xl leading-relaxed">
          Ivaretatt er laget for ledere som vil ta bedre vare på folkene sine, med nøktern bruk av data og tydelige rammer for personvern.
        </p>
      </div>
    </footer>
  );
}

function PublicHome({ onNavigate }: { onNavigate: (view: PublicView) => void }) {
  return (
    <main className="bg-slate-50 text-slate-800">
      <section
        className="relative flex h-[calc(100svh-8rem)] min-h-[420px] max-h-[680px] items-center overflow-hidden bg-slate-800"
        style={{
          backgroundImage: `url(${heroImage})`,
          backgroundPosition: "center",
          backgroundSize: "cover",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/85 via-slate-800/45 to-slate-900/5" />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="max-w-2xl text-white">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-white/90 backdrop-blur-sm">
              <UsersRound className="h-3.5 w-3.5" />
              For små arbeidsplasser med store menneskelige detaljer
            </p>
            <h1 className="font-display text-5xl font-black leading-[0.95] tracking-normal sm:text-6xl lg:text-7xl">
              Ivaretatt
            </h1>
            <p className="mt-5 max-w-xl text-base font-medium leading-7 text-white/90 sm:text-lg">
              Husk bursdager, jubileer og viktige merkedager før de glipper. Ivaretatt gir ledere en trygg, enkel måte å følge opp de små markeringene som får folk til å føle seg sett.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button
                id="public-hero-login"
                variant="primary"
                onClick={() => onNavigate("login")}
                className="bg-white px-5 py-3 text-sm text-slate-900 hover:bg-slate-100"
              >
                Logg inn
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                id="public-hero-privacy"
                variant="secondary"
                onClick={() => onNavigate("privacy")}
                className="border-white/35 bg-white/10 px-5 py-3 text-sm text-white hover:bg-white/20"
              >
                <ShieldCheck className="h-4 w-4" />
                Personvern
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
        {valueCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title}>
              <Card className="h-full p-5">
                <div className="flex h-full flex-col gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-800">{card.title}</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{card.text}</p>
                  </div>
                </div>
              </Card>
            </div>
          );
        })}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="grid gap-6 rounded-3xl border border-slate-150 bg-white p-5 shadow-xs md:grid-cols-[1fr_auto] md:items-center md:p-7">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-indigo-700">Tillit og ansvar</p>
            <h2 className="mt-2 font-display text-2xl font-bold text-slate-800">Norsk selskap, tydelig avsender.</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Ivaretatt leveres av Holteberg Kontinuum. Offentlig selskapsinformasjon og kontaktpunkt ligger synlig, slik at piloter og kunder vet hvem som står bak tjenesten.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-150 bg-slate-50 p-4 text-sm text-slate-600">
            <p className="font-semibold text-slate-800">Holteberg Kontinuum</p>
            <p className="mt-1">Org.nr 837 924 782</p>
            <p>Søgne</p>
            <a className="mt-3 inline-flex items-center gap-1.5 font-semibold text-indigo-700 hover:text-indigo-800" href={`mailto:${contactEmail}`}>
              <Mail className="h-4 w-4" />
              {contactEmail}
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}

function PublicPrivacy({ onNavigate }: { onNavigate: (view: PublicView) => void }) {
  const privacyItems = [
    "Ivaretatt skal lagre minst mulig: navn, merkedager, enkle valg for markering og nødvendig kontaktinformasjon der det trengs.",
    "Appen er ikke et HR-system og skal ikke brukes til diagnoser, helseopplysninger eller private notater om ansatte.",
    "AI-funksjoner skal bare få det som er nødvendig for teksten som lages, og ikke hele ansattlisten.",
  ];

  return (
    <main className="bg-slate-50 text-slate-800">
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <p className="inline-flex items-center gap-2 rounded-full border border-indigo-150 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
          <ShieldCheck className="h-3.5 w-3.5" />
          Offentlig personvern
        </p>
        <h1 className="mt-5 font-display text-4xl font-black leading-tight text-slate-900 sm:text-5xl">
          Personvern i Ivaretatt
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">
          Ivaretatt er bygd for å hjelpe ledere med å huske menneskelige markeringer, uten å samle mer informasjon enn nødvendig. Denne siden beskriver prinsippene bak tjenesten før innlogging.
        </p>

        <div className="mt-8 grid gap-4">
          {privacyItems.map((item) => (
            <div key={item}>
              <Card className="p-5">
                <div className="flex gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <p className="text-sm leading-6 text-slate-600">{item}</p>
                </div>
              </Card>
            </div>
          ))}
        </div>

        <Card className="mt-8 p-5">
          <h2 className="font-display text-xl font-bold text-slate-800">Kontakt og behandlingsansvar</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Tjenesten leveres av {companyLine}. Ved spørsmål om pilot, databehandling eller innsyn kan du ta kontakt på{" "}
            <a className="font-semibold text-indigo-700 hover:text-indigo-800" href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>.
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Endelige databehandleravtaler, rutiner og retention-vinduer må bekreftes før reell produksjonsbruk.
          </p>
        </Card>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button variant="primary" onClick={() => onNavigate("login")} className="px-5 py-3 text-sm">
            Logg inn
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button variant="secondary" onClick={() => onNavigate("home")} className="px-5 py-3 text-sm">
            Til forsiden
          </Button>
        </div>
      </section>
    </main>
  );
}

export default function PublicSite() {
  const [view, setView] = useState<PublicView>(() => readViewFromHash());

  useEffect(() => {
    const syncView = () => setView(readViewFromHash());
    window.addEventListener("hashchange", syncView);
    return () => window.removeEventListener("hashchange", syncView);
  }, []);

  const navigate = (nextView: PublicView) => {
    if (nextView === "home") {
      window.history.pushState(null, "", `${window.location.pathname}${window.location.search}`);
      setView("home");
    } else {
      const nextHash = nextView === "privacy" ? "#personvern" : "#login";
      if (window.location.hash === nextHash) setView(nextView);
      else window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (view === "login") return <LoginScreen />;

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <PublicNavigation currentView={view} onNavigate={navigate} />
      {view === "privacy" ? <PublicPrivacy onNavigate={navigate} /> : <PublicHome onNavigate={navigate} />}
      <PublicFooter onNavigate={navigate} />
    </div>
  );
}
