import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  FileImage,
  Film,
  GraduationCap,
  Heart,
  LayoutDashboard,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Mail,
  MessageCircle,
  Play,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Video,
  X,
  Zap,
} from "lucide-react";
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  HashRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import {
  apiRequest,
  clearSession,
  getStoredUser,
  normalizeUser,
  saveSession,
} from "./api.js";

const SessionContext = createContext(null);
const DEPARTMENTS = ["CSE", "ECE", "EIE", "MECH", "CIVIL"];
const VIDEO_DEPARTMENTS = ["CSE", "ECE", "EIE", "Civil", "Mechanical", "MECH", "CIVIL"];
const DEPARTMENT_NAMES = {
  CSE: "Computer Science",
  ECE: "Electronics & Communication",
  EIE: "Electronics & Instrumentation",
  MECH: "Mechanical",
  CIVIL: "Civil",
};

function useSession() {
  return useContext(SessionContext);
}

function App() {
  const [user, setUser] = useState(getStoredUser);
  const [ready, setReady] = useState(() => !localStorage.getItem("token"));

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      setReady(true);
      return;
    }

    if (user) {
      setReady(true);
      return;
    }

    let active = true;
    apiRequest("/auth/me")
      .then((result) => {
        const restoredUser = normalizeUser(result.user || result);
        if (active) {
          setUser(restoredUser);
          localStorage.setItem("user", JSON.stringify(restoredUser));
        }
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const session = useMemo(() => ({ user, setUser, ready }), [user, ready]);
  return (
    <SessionContext.Provider value={session}>
      <HashRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/landing" element={<Navigate to="/" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <AdminPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </SessionContext.Provider>
  );
}

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, ready } = useSession();
  if (!ready) return <FullScreenLoader label="Restoring your session" />;
  if (!localStorage.getItem("token") || !user) {
    return <Navigate to="/login" replace />;
  }
  if (adminOnly && user.role !== "ROLE_ADMIN") {
    return <Navigate to="/dashboard" replace />;
  }
  if (!adminOnly && user.role === "ROLE_ADMIN") {
    return <Navigate to="/admin" replace />;
  }
  return children;
}

function FullScreenLoader({ label = "Loading" }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f6fb]">
      <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-sm font-semibold text-slate-600 shadow-soft">
        <LoaderCircle className="animate-spin text-brand-500" size={19} />
        {label}
      </div>
    </main>
  );
}

function Brand({ light = false, compact = false }) {
  return (
    <Link className="inline-flex items-center gap-3" to="/">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-indigo-700 text-white shadow-lg shadow-indigo-300/30">
        <GraduationCap size={23} strokeWidth={2.2} />
      </span>
      {!compact && (
        <span>
          <span
            className={`block font-display text-[15px] font-extrabold tracking-tight ${
              light ? "text-white" : "text-ink"
            }`}
          >
            AKNU Learning
          </span>
          <span className={`block text-[11px] ${light ? "text-white/65" : "text-slate-500"}`}>
            Peer learning, made smarter
          </span>
        </span>
      )}
    </Link>
  );
}

function PrimaryButton({ children, className = "", ...props }) {
  return (
    <button
      className={`focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand-500/20 transition hover:-translate-y-0.5 hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

function OutlineButton({ children, className = "", ...props }) {
  return (
    <button
      className={`focus-ring inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-brand-100 hover:bg-brand-50 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

function LandingPage() {
  const [stats, setStats] = useState({ students: null, videos: null });
  useEffect(() => {
    Promise.all([
      apiRequest("/students/count").catch(() => null),
      Promise.all(
        VIDEO_DEPARTMENTS.map((department) =>
          apiRequest(`/videos/department/${encodeURIComponent(department)}`).catch(() => null),
        ),
      ),
    ]).then(([studentResult, videoResults]) => {
      const videos = new Set(videoResults.flatMap((result) => result?.videos || []).map((video) => video.id)).size;
      setStats({
        students: studentResult?.totalStudents ?? null,
        videos,
      });
    });
  }, []);

  return (
    <div className="min-h-screen overflow-hidden bg-[#f7f8fc]">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Brand />
        <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
          <a className="transition hover:text-brand-600" href="#how-it-works">How it works</a>
          <a className="transition hover:text-brand-600" href="#features">Features</a>
          <Link className="transition hover:text-brand-600" to="/login">Sign in</Link>
        </nav>
        <Link
          className="focus-ring inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-700"
          to="/register"
        >
          Join the community <ArrowRight size={16} />
        </Link>
      </header>

      <main>
        <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:px-12 lg:pb-28 lg:pt-16">
          <div className="pointer-events-none absolute -left-44 top-4 h-96 w-96 rounded-full bg-violet-200/30 blur-3xl" />
          <div className="relative z-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white px-3.5 py-2 text-xs font-bold text-brand-700 shadow-sm">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-100">
                <Sparkles size={12} />
              </span>
              Your campus learning community
            </div>
            <h1 className="font-display max-w-2xl text-5xl font-extrabold leading-[1.08] tracking-[-0.055em] text-ink sm:text-6xl lg:text-[4.35rem]">
              Learn better,
              <br />
              <span className="bg-gradient-to-r from-brand-600 via-violet-600 to-fuchsia-500 bg-clip-text text-transparent">
                together.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              A smarter place to share what you know, discover lessons from your peers, and get
              unstuck with an AI tutor built around your study material.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-brand-500/25 transition hover:-translate-y-0.5 hover:bg-brand-700"
                to="/register"
              >
                Get started <ArrowRight size={17} />
              </Link>
              <Link
                className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition hover:border-brand-100 hover:text-brand-700"
                to="/login"
              >
                Explore the platform <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className="mt-10 flex items-center gap-4">
              <div className="flex -space-x-2">
                {["S", "A", "K", "M"].map((letter, index) => (
                  <span
                    className={`grid h-9 w-9 place-items-center rounded-full border-2 border-[#f7f8fc] text-xs font-extrabold text-white ${
                      ["bg-violet-500", "bg-sky-500", "bg-emerald-500", "bg-amber-500"][index]
                    }`}
                    key={letter}
                  >
                    {letter}
                  </span>
                ))}
              </div>
              <p className="text-xs leading-5 text-slate-500">
                <strong className="text-slate-700">Made for curious minds.</strong>
                <br />A campus community growing every day.
              </p>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[540px]">
            <div className="absolute -right-7 top-8 h-56 w-56 rounded-full bg-fuchsia-200/50 blur-3xl" />
            <div className="absolute -bottom-5 left-8 h-48 w-48 rounded-full bg-sky-200/60 blur-3xl" />
            <div className="relative rounded-[2rem] border border-white/80 bg-gradient-to-br from-[#eef0ff] via-[#f2edff] to-[#e9f8ff] p-5 shadow-[0_35px_90px_rgba(74,77,145,0.17)] sm:p-8">
              <div className="absolute right-8 top-8 h-20 w-20 rounded-full border-[14px] border-white/50" />
              <div className="relative rounded-[1.4rem] border border-white/80 bg-white/80 p-5 shadow-xl shadow-indigo-900/5 backdrop-blur-xl sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">
                      Your learning space
                    </p>
                    <h2 className="mt-1 font-display text-xl font-extrabold text-ink">
                      Good afternoon, learner
                    </h2>
                  </div>
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-50 text-amber-500">
                    <Zap size={21} fill="currentColor" />
                  </span>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-brand-50 p-4">
                    <BookOpen className="text-brand-600" size={19} />
                    <p className="mt-4 font-display text-2xl font-extrabold text-ink">
                      {stats.videos ?? "—"}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">Shared lessons</p>
                  </div>
                  <div className="rounded-2xl bg-emerald-50 p-4">
                    <Users className="text-emerald-600" size={19} />
                    <p className="mt-4 font-display text-2xl font-extrabold text-ink">
                      {stats.students ?? "—"}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">Campus learners</p>
                  </div>
                </div>
                <div className="mt-4 rounded-2xl border border-slate-100 bg-white p-4">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-100 text-brand-600">
                      <Sparkles size={19} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-800">Meet your AI study partner</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        Ask questions from your notes and PDFs
                      </p>
                    </div>
                    <ArrowUpRight className="text-slate-400" size={17} />
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" /> Ready when you are
                  </span>
                  <span>AKNU · Peer learning</span>
                </div>
              </div>
              <div className="absolute -left-6 bottom-10 hidden items-center gap-3 rounded-2xl border border-white bg-white px-4 py-3 shadow-xl sm:flex">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-500">
                  <Heart size={19} fill="currentColor" />
                </span>
                <span>
                  <strong className="block text-xs text-ink">Learn from each other</strong>
                  <span className="text-[11px] text-slate-500">Every voice adds value</span>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="border-y border-slate-100 bg-white/80 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-600">
                One space, more ways to grow
              </p>
              <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                Make every study session count.
              </h2>
              <p className="mt-4 text-sm leading-6 text-slate-500">
                Find your next explanation, share your own, or bring your course material to a
                tutor that can help you make sense of it.
              </p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              <FeatureCard
                icon={Video}
                tint="bg-sky-50 text-sky-600"
                label="Peer video library"
                description="Browse lessons from students across departments and subjects."
                number="01"
              />
              <FeatureCard
                icon={Sparkles}
                tint="bg-violet-50 text-brand-600"
                label="AI study partner"
                description="Ask questions from your notes, PDFs, or images and keep learning."
                number="02"
              />
              <FeatureCard
                icon={Users}
                tint="bg-emerald-50 text-emerald-600"
                label="A learning community"
                description="Share knowledge, join the conversation, and grow together."
                number="03"
              />
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
          <div className="grid items-center gap-10 rounded-[2rem] bg-ink px-6 py-10 text-white sm:px-10 lg:grid-cols-[1fr_auto] lg:px-14">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-violet-300">
                Your next great study session starts here
              </p>
              <h2 className="font-display mt-3 max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl">
                Bring your questions. Leave with clarity.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300">
                Create your student account and explore a campus-powered library of lessons with
                an AI tutor by your side.
              </p>
            </div>
            <Link
              className="focus-ring inline-flex items-center justify-center gap-2 self-center rounded-xl bg-white px-6 py-3.5 text-sm font-extrabold text-ink transition hover:bg-violet-50"
              to="/register"
            >
              Create your account <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/70 bg-white px-5 py-6 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Brand />
          <p className="text-xs text-slate-500">© {new Date().getFullYear()} Adikavi Nannaya University</p>
          <Link className="text-xs font-bold text-slate-600 hover:text-brand-600" to="/login">
            Student & admin sign in
          </Link>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon: Icon, tint, label, description, number }) {
  return (
    <article className="group rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_5px_24px_rgba(29,42,75,0.04)] transition hover:-translate-y-1 hover:shadow-soft">
      <div className="flex items-start justify-between">
        <span className={`grid h-12 w-12 place-items-center rounded-2xl ${tint}`}>
          <Icon size={22} />
        </span>
        <span className="font-display text-sm font-extrabold text-slate-300">{number}</span>
      </div>
      <h3 className="font-display mt-7 text-lg font-extrabold text-ink">{label}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
      <div className="mt-5 h-1 w-10 rounded-full bg-brand-100 transition-all group-hover:w-16 group-hover:bg-brand-500" />
    </article>
  );
}

function AuthLayout({ children, title, caption, eyebrow, icon: Icon = GraduationCap }) {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[.88fr_1.12fr]">
      <aside className="relative hidden min-h-screen overflow-hidden bg-[#17182c] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="absolute -right-32 top-20 h-96 w-96 rounded-full bg-brand-500/20 blur-[100px]" />
        <div className="absolute -bottom-44 -left-20 h-[30rem] w-[30rem] rounded-full bg-fuchsia-500/10 blur-[100px]" />
        <div className="relative z-10">
          <Brand light />
          <div className="mt-24 max-w-md">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-violet-200 ring-1 ring-white/15">
              <Icon size={27} />
            </span>
            <p className="mt-8 text-xs font-extrabold uppercase tracking-[0.2em] text-violet-300">
              {eyebrow}
            </p>
            <h1 className="font-display mt-4 text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
              {title}
            </h1>
            <p className="mt-5 text-base leading-7 text-slate-300">{caption}</p>
          </div>
          <div className="mt-10 grid max-w-md gap-3">
            {[
              ["Learn together", "Discover explanations from your campus community."],
              ["Study with AI", "Get help grounded in your own course materials."],
            ].map(([heading, text]) => (
              <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4" key={heading}>
                <p className="text-sm font-bold">{heading}</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">{text}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-500">
          <span>AKNU Learning · Peer-to-peer</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={14} /> Secure access
          </span>
        </div>
      </aside>
      <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[500px]">
          <div className="mb-10 flex items-center justify-between lg:hidden">
            <Brand />
            <Link className="text-sm font-bold text-slate-600 hover:text-brand-600" to="/">
              Home
            </Link>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

function FormField({ label, icon: Icon, className = "", ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-2 block text-xs font-bold text-slate-700">{label}</span>}
      <span className="relative block">
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={17}
          />
        )}
        <input
          className={`focus-ring w-full rounded-xl border border-slate-200 bg-white py-3 text-sm text-slate-800 placeholder:text-slate-400 hover:border-slate-300 ${
            Icon ? "pl-11" : "pl-3.5"
          } pr-3.5`}
          {...props}
        />
      </span>
    </label>
  );
}

function Alert({ type = "error", children }) {
  if (!children) return null;
  const styles =
    type === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : "border-rose-200 bg-rose-50 text-rose-700";
  return <div role="alert" className={`rounded-xl border px-4 py-3 text-sm font-medium ${styles}`}>{children}</div>;
}

function LoginPage() {
  const navigate = useNavigate();
  const { setUser } = useSession();
  const [role, setRole] = useState("student");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showForgot, setShowForgot] = useState(false);
  const [forgotRoll, setForgotRoll] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [forgotBusy, setForgotBusy] = useState(false);
  const [resetNotice, setResetNotice] = useState("");

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const credentials =
      role === "student"
        ? { rollNumber: String(form.get("rollNumber")).trim(), password: form.get("password") }
        : { email: String(form.get("email")).trim(), password: form.get("password") };

    try {
      const result = await apiRequest(role === "student" ? "/auth/login" : "/auth/admin/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      });
      const token = result.token || result.accessToken || result.jwt;
      if (!token || !result.user) {
        throw new Error("The server did not return a valid sign-in session.");
      }
      const currentUser = normalizeUser({
        ...result.user,
        role: result.user.role || (role === "admin" ? "ROLE_ADMIN" : "ROLE_STUDENT"),
      });
      saveSession(token, currentUser);
      setUser(currentUser);
      navigate(currentUser.role === "ROLE_ADMIN" ? "/admin" : "/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.message || "Sign in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function loadSecurityQuestion() {
    setError("");
    setForgotBusy(true);
    try {
      const result = await apiRequest("/auth/security-question", {
        method: "POST",
        body: JSON.stringify({ rollNumber: forgotRoll.trim() }),
      });
      setSecurityQuestion(result.question || "");
      if (!result.question) throw new Error("No security question was returned for this account.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setForgotBusy(false);
    }
  }

  async function resetPassword(event) {
    event.preventDefault();
    setError("");
    setForgotBusy(true);
    try {
      const verification = await apiRequest("/auth/verify-security", {
        method: "POST",
        body: JSON.stringify({
          rollNumber: forgotRoll.trim(),
          securityAnswer: securityAnswer.trim(),
        }),
      });
      if (!verification.resetToken) throw new Error("Security verification did not return a reset token.");
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ resetToken: verification.resetToken, newPassword }),
      });
      setShowForgot(false);
      setSecurityQuestion("");
      setSecurityAnswer("");
      setNewPassword("");
      setError("");
      setResetNotice("Password reset successfully. Sign in with your new password.");
    } catch (requestError) {
      setError(requestError.message || "Password reset failed.");
    } finally {
      setForgotBusy(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Keep your learning momentum going."
      caption="Sign in to pick up where you left off, explore fresh lessons, and get help from your AI study partner."
      icon={LockKeyhole}
    >
      <div className="mb-7">
        <Link className="mb-7 hidden items-center gap-2 text-xs font-bold text-slate-500 hover:text-brand-600 lg:inline-flex" to="/">
          <ArrowLeft size={14} /> Back to home
        </Link>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-600">Your space is waiting</p>
        <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-ink">
          {showForgot ? "Reset your password" : "Sign in to continue"}
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          {showForgot ? "Verify your security answer to set a new password." : "Use your student or administrator account."}
        </p>
      </div>
      <Alert>{error}</Alert>
      <Alert type="success">{resetNotice}</Alert>
      {!showForgot ? (
        <>
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1.5">
            {["student", "admin"].map((nextRole) => (
              <button
                className={`focus-ring rounded-lg px-3 py-2.5 text-sm font-bold capitalize transition ${
                  role === nextRole ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-slate-800"
                }`}
                key={nextRole}
                onClick={() => setRole(nextRole)}
                type="button"
              >
                {nextRole === "student" ? "Student" : "Administrator"}
              </button>
            ))}
          </div>
          <form className="space-y-4" onSubmit={handleLogin}>
            {role === "student" ? (
              <FormField
                autoComplete="username"
                icon={Users}
                label="Roll number"
                name="rollNumber"
                placeholder="e.g. 20A31A05XX"
                required
              />
            ) : (
              <FormField
                autoComplete="username"
                icon={Mail}
                label="Administrator email"
                name="email"
                placeholder="admin@example.com"
                required
                type="email"
              />
            )}
            <FormField
              autoComplete="current-password"
              icon={LockKeyhole}
              label="Password"
              name="password"
              placeholder="Enter your password"
              required
              type="password"
            />
            <div className="flex justify-end">
              {role === "student" && (
                <button
                  className="text-xs font-bold text-brand-600 hover:text-brand-700"
                  onClick={() => {
                    setShowForgot(true);
                    setError("");
                  }}
                  type="button"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <PrimaryButton className="w-full py-3.5" disabled={busy} type="submit">
              {busy ? <LoaderCircle className="animate-spin" size={17} /> : null}
              Sign in to your account <ArrowRight size={16} />
            </PrimaryButton>
          </form>
          <p className="mt-7 text-center text-sm text-slate-500">
            New to AKNU Learning?{" "}
            <Link className="font-extrabold text-brand-600 hover:text-brand-700" to="/register">
              Create an account
            </Link>
          </p>
        </>
      ) : (
        <form className="space-y-4" onSubmit={resetPassword}>
          <FormField
            autoComplete="username"
            icon={Users}
            label="Student roll number"
            onChange={(event) => {
              setForgotRoll(event.target.value);
              setSecurityQuestion("");
            }}
            placeholder="Enter your roll number"
            required
            value={forgotRoll}
          />
          {!securityQuestion ? (
            <OutlineButton className="w-full py-3" disabled={!forgotRoll.trim() || forgotBusy} onClick={loadSecurityQuestion} type="button">
              {forgotBusy ? <LoaderCircle className="animate-spin" size={16} /> : null}
              Get security question
            </OutlineButton>
          ) : (
            <>
              <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">
                {securityQuestion}
              </div>
              <FormField
                autoComplete="off"
                icon={CircleHelp}
                label="Your answer"
                onChange={(event) => setSecurityAnswer(event.target.value)}
                placeholder="Enter your security answer"
                required
                value={securityAnswer}
              />
              <FormField
                autoComplete="new-password"
                icon={LockKeyhole}
                label="New password"
                minLength={6}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="At least 6 characters"
                required
                type="password"
                value={newPassword}
              />
              <PrimaryButton className="w-full py-3.5" disabled={forgotBusy} type="submit">
                {forgotBusy ? <LoaderCircle className="animate-spin" size={17} /> : null}
                Set new password
              </PrimaryButton>
            </>
          )}
          <button
            className="w-full py-2 text-sm font-bold text-slate-500 hover:text-brand-600"
            onClick={() => {
              setShowForgot(false);
              setError("");
            }}
            type="button"
          >
            Back to sign in
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

function RegisterPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleRegister(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError("");
    setSuccess("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    const confirmPassword = String(form.get("confirmPassword"));
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    const registration = {
      fullName: String(form.get("fullName")).trim(),
      rollNumber: String(form.get("rollNumber")).trim(),
      department: form.get("department"),
      email: String(form.get("email")).trim(),
      password,
      securityQuestion: form.get("securityQuestion"),
      securityAnswer: String(form.get("securityAnswer")).trim(),
    };
    try {
      await apiRequest("/students/register", {
        method: "POST",
        body: JSON.stringify(registration),
      });
      setSuccess("Account created. You can now sign in with your student credentials.");
      formElement.reset();
    } catch (requestError) {
      setError(requestError.message || "Registration failed. Please check your details.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Start learning together"
      title="Your next big idea starts with a question."
      caption="Join your campus community to share lessons, explore new perspectives, and study with your own AI tutor."
      icon={Sparkles}
    >
      <div className="mb-7">
        <Link className="mb-7 hidden items-center gap-2 text-xs font-bold text-slate-500 hover:text-brand-600 lg:inline-flex" to="/">
          <ArrowLeft size={14} /> Back to home
        </Link>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-600">Student registration</p>
        <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-ink">Create your account</h2>
        <p className="mt-2 text-sm text-slate-500">A few details and you’re ready to learn.</p>
      </div>
      <div className="space-y-3">
        <Alert>{error}</Alert>
        <Alert type="success">{success}</Alert>
      </div>
      <form className="mt-5 space-y-3.5" onSubmit={handleRegister}>
        <FormField autoComplete="name" label="Full name" name="fullName" placeholder="Your full name" required />
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField autoComplete="username" label="Roll number" name="rollNumber" placeholder="e.g. 20A31A05XX" required />
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-700">Department</span>
            <span className="relative block">
              <select className="focus-ring w-full appearance-none rounded-xl border border-slate-200 bg-white px-3.5 py-3 pr-9 text-sm text-slate-700 hover:border-slate-300" defaultValue="" name="department" required>
                <option disabled value="">Choose department</option>
                {DEPARTMENTS.map((department) => (
                  <option key={department} value={department}>
                    {department} · {DEPARTMENT_NAMES[department]}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            </span>
          </label>
        </div>
        <FormField autoComplete="email" icon={Mail} label="Email address" name="email" placeholder="you@university.edu" required type="email" />
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField autoComplete="new-password" label="Password" minLength={6} name="password" placeholder="At least 6 characters" required type="password" />
          <FormField autoComplete="new-password" label="Confirm password" minLength={6} name="confirmPassword" placeholder="Type it again" required type="password" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-700">Security question</span>
            <select className="focus-ring w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700" defaultValue="" name="securityQuestion" required>
              <option disabled value="">Choose a question</option>
              <option value="What was the name of your first school?">What was your first school?</option>
              <option value="What is your favorite book?">What is your favorite book?</option>
              <option value="What city were you born in?">What city were you born in?</option>
              <option value="What was your childhood nickname?">What was your childhood nickname?</option>
            </select>
          </label>
          <FormField autoComplete="off" label="Security answer" name="securityAnswer" placeholder="Your answer" required />
        </div>
        <PrimaryButton className="mt-2 w-full py-3.5" disabled={busy} type="submit">
          {busy ? <LoaderCircle className="animate-spin" size={17} /> : null}
          Create student account <ArrowRight size={16} />
        </PrimaryButton>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link className="font-extrabold text-brand-600 hover:text-brand-700" to="/login">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

function DashboardPage() {
  const { user, setUser } = useSession();
  const navigate = useNavigate();
  const [videos, setVideos] = useState([]);
  const [students, setStudents] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [department, setDepartment] = useState("All");
  const [search, setSearch] = useState("");
  const [myVideosOnly, setMyVideosOnly] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [notice, setNotice] = useState("");

  async function loadDashboard() {
    setBusy(true);
    setError("");
    const [videoResults, studentResult] = await Promise.all([
      Promise.all(
        VIDEO_DEPARTMENTS.map((item) =>
          apiRequest(`/videos/department/${encodeURIComponent(item)}`).catch(() => null),
        ),
      ),
      apiRequest("/students/count").catch(() => null),
    ]);
    const allVideos = [...new Map(
      videoResults.flatMap((result) => result?.videos || []).map((video) => [video.id, video]),
    ).values()]
      .sort((a, b) => new Date(b.uploadDate || 0) - new Date(a.uploadDate || 0));
    setVideos(allVideos);
    setStudents(studentResult?.totalStudents ?? null);
    const failedDepartmentCount = videoResults.filter((result) => result === null).length;
    if (failedDepartmentCount === videoResults.length) {
      setError("Could not load videos. Check that the Java API is running, then try again.");
    } else if (failedDepartmentCount > 0) {
      setError(`${failedDepartmentCount} department feed${failedDepartmentCount === 1 ? "" : "s"} could not load. The available lessons are still shown.`);
    }
    setBusy(false);
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  function signOut() {
    clearSession();
    setUser(null);
    navigate("/", { replace: true });
  }

  const visibleVideos = useMemo(() => {
    const normalizedQuery = search.trim().toLowerCase();
    return videos.filter((video) => {
      const inDepartment = department === "All" || departmentCode(video.department) === department;
      const isMine = !myVideosOnly || video.uploaderRollNumber === user?.rollNumber;
      const matchesSearch =
        !normalizedQuery ||
        [video.title, video.subject, video.description, video.uploaderName, video.department]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(normalizedQuery));
      return inDepartment && isMine && matchesSearch;
    });
  }, [videos, department, myVideosOnly, search, user]);

  function notify(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3800);
  }

  return (
    <div className="min-h-screen bg-[#f5f6fb] text-ink">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-[250px] shrink-0 flex-col border-r border-slate-200/70 bg-white px-5 py-6 lg:flex">
          <Brand />
          <div className="mt-10">
            <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.17em] text-slate-400">Workspace</p>
            <nav className="mt-3 space-y-1">
              <SidebarButton active={!myVideosOnly} icon={LayoutDashboard} label="Discover" onClick={() => setMyVideosOnly(false)} />
              <SidebarButton active={myVideosOnly} icon={Film} label="My videos" onClick={() => setMyVideosOnly(true)} />
              <SidebarButton icon={Sparkles} label="AI study partner" onClick={() => setChatOpen(true)} />
            </nav>
          </div>
          <div className="mt-9">
            <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.17em] text-slate-400">Departments</p>
            <nav className="mt-3 space-y-1">
              <SidebarButton active={department === "All"} label="All departments" onClick={() => setDepartment("All")} />
              {DEPARTMENTS.map((item) => (
                <SidebarButton
                  active={department === item}
                  key={item}
                  label={item}
                  onClick={() => setDepartment(item)}
                  sublabel={DEPARTMENT_NAMES[item]}
                />
              ))}
            </nav>
          </div>
          <div className="mt-auto rounded-2xl bg-gradient-to-br from-[#eeeaff] to-[#f8f2ff] p-4">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-white text-brand-600 shadow-sm">
              <Sparkles size={18} />
            </div>
            <p className="mt-3 text-sm font-extrabold text-ink">Need a hand?</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">Ask your AI tutor about course notes or a tricky topic.</p>
            <button className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-brand-600 hover:text-brand-700" onClick={() => setChatOpen(true)}>
              Start a chat <ArrowRight size={13} />
            </button>
          </div>
          <button className="mt-5 flex items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-slate-50" onClick={signOut}>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600">
              <LogOut size={16} />
            </span>
            <span className="text-xs font-bold text-slate-500">Sign out</span>
          </button>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-[#f8f9fc]/90 px-4 py-4 backdrop-blur-xl sm:px-7 lg:px-10">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="lg:hidden"><Brand compact /></span>
                <div className="hidden sm:block">
                  <p className="text-xs font-bold text-slate-500">Your learning community</p>
                  <p className="font-display mt-0.5 text-lg font-extrabold text-ink">Discover & learn</p>
                </div>
              </div>
              <div className="flex flex-1 items-center justify-end gap-3 sm:flex-none">
                <label className="relative hidden w-full max-w-[340px] sm:block">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                  <input
                    className="focus-ring w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm placeholder:text-slate-400"
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search videos, subjects..."
                    value={search}
                  />
                </label>
                <button
                  aria-label="Open AI study partner"
                  className="focus-ring grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white shadow-md shadow-brand-500/20 transition hover:bg-brand-700"
                  onClick={() => setChatOpen(true)}
                >
                  <Sparkles size={18} />
                </button>
                <div className="hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 sm:flex">
                  <Avatar user={user} />
                  <span className="max-w-32 truncate text-xs font-extrabold text-slate-700">{user.fullName}</span>
                </div>
                <button className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 hover:bg-white lg:hidden" onClick={signOut} title="Sign out">
                  <LogOut size={17} />
                </button>
              </div>
            </div>
            <label className="relative mt-3 block sm:hidden">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
              <input
                className="focus-ring w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm placeholder:text-slate-400"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search videos or subjects..."
                value={search}
              />
            </label>
            <div className="mt-3 flex gap-2 lg:hidden">
              {[
                [false, "Discover"],
                [true, "My videos"],
              ].map(([isMine, label]) => (
                <button
                  className={`rounded-lg px-3 py-2 text-[11px] font-extrabold ${
                    myVideosOnly === isMine ? "bg-brand-50 text-brand-700" : "bg-white text-slate-500 ring-1 ring-slate-200"
                  }`}
                  key={label}
                  onClick={() => setMyVideosOnly(isMine)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
          </header>

          <div className="mx-auto max-w-6xl px-4 pb-14 pt-7 sm:px-7 lg:px-10 lg:pt-9">
            {notice && (
              <div className="fixed right-5 top-5 z-[70] flex items-center gap-2 rounded-xl border border-emerald-100 bg-white px-4 py-3 text-sm font-bold text-emerald-700 shadow-soft">
                <Check size={17} /> {notice}
              </div>
            )}
            <section className="relative overflow-hidden rounded-[1.75rem] bg-[#20203a] px-6 py-7 text-white sm:px-8 sm:py-9">
              <div className="absolute -right-12 -top-32 h-72 w-72 rounded-full bg-brand-500/30 blur-[75px]" />
              <div className="absolute -bottom-40 right-1/4 h-64 w-64 rounded-full bg-fuchsia-500/15 blur-[75px]" />
              <div className="relative z-10 grid items-center gap-7 md:grid-cols-[1fr_auto]">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-violet-100">
                    <Sparkles size={13} /> YOUR CAMPUS, YOUR KNOWLEDGE
                  </div>
                  <h1 className="font-display mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Hey {firstName(user.fullName)}, what are you learning today?
                  </h1>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                    Explore ideas shared by your peers, or ask your AI tutor to help with a concept.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <PrimaryButton className="bg-white !text-ink shadow-none hover:bg-violet-50" onClick={() => setUploadOpen(true)}>
                      <Plus size={16} /> Share a lesson
                    </PrimaryButton>
                    <button className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/15" onClick={() => setChatOpen(true)}>
                      <Sparkles size={16} /> Ask AI tutor
                    </button>
                  </div>
                </div>
                <div className="hidden min-w-[190px] rounded-2xl border border-white/10 bg-white/[0.07] p-4 md:block">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300">Community pulse</span>
                    <ArrowDownRight className="text-emerald-300" size={16} />
                  </div>
                  <p className="font-display mt-3 text-3xl font-extrabold">{videos.length}</p>
                  <p className="mt-1 text-xs text-slate-400">lessons ready to explore</p>
                  <div className="mt-4 flex -space-x-2">
                    {["bg-violet-400", "bg-sky-400", "bg-emerald-400", "bg-amber-400"].map((color, index) => (
                      <span className={`h-7 w-7 rounded-full border-2 border-[#25253e] ${color}`} key={index} />
                    ))}
                    <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-[#25253e] bg-white text-[9px] font-extrabold text-ink">+</span>
                  </div>
                </div>
              </div>
            </section>

            <section className="mt-5 grid gap-3 sm:grid-cols-3">
              <StatCard icon={BookOpen} label="Lessons to explore" value={videos.length} tint="bg-violet-50 text-brand-600" />
              <StatCard icon={Users} label="Campus learners" value={students ?? "—"} tint="bg-emerald-50 text-emerald-600" />
              <StatCard icon={Film} label="Your contributions" value={videos.filter((video) => video.uploaderRollNumber === user.rollNumber).length} tint="bg-sky-50 text-sky-600" />
            </section>

            <section className="mt-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold text-brand-600">{myVideosOnly ? "YOUR CONTRIBUTIONS" : "THE COMMUNITY LIBRARY"}</p>
                  <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-ink">
                    {myVideosOnly ? "My videos" : "Find your next aha moment"}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-500">{visibleVideos.length} {visibleVideos.length === 1 ? "lesson" : "lessons"} to explore</p>
                </div>
                <button className="inline-flex items-center gap-2 self-start rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-700 ring-1 ring-slate-200 transition hover:text-brand-600 sm:self-auto" onClick={() => setUploadOpen(true)}>
                  <Upload size={16} /> Upload lesson
                </button>
              </div>
              <div className="custom-scrollbar mt-5 flex gap-2 overflow-x-auto pb-2">
                {["All", ...DEPARTMENTS].map((item) => (
                  <button
                    className={`focus-ring shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition ${
                      department === item ? "bg-ink text-white shadow-md" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-600"
                    }`}
                    key={item}
                    onClick={() => setDepartment(item)}
                  >
                    {item === "All" ? "All departments" : item}
                  </button>
                ))}
              </div>
              {error && (
                <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-4 sm:flex-row sm:items-center">
                  <p className="text-sm font-medium text-rose-700">{error}</p>
                  <OutlineButton className="!border-rose-200 !bg-white !text-rose-700" onClick={loadDashboard}>Try again</OutlineButton>
                </div>
              )}
              {busy ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {[0, 1, 2].map((item) => <VideoSkeleton key={item} />)}
                </div>
              ) : visibleVideos.length ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {visibleVideos.map((video) => (
                    <VideoCard
                      key={video.id}
                      isMine={video.uploaderRollNumber === user.rollNumber}
                      onOpen={() => setSelectedVideo(video)}
                      video={video}
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
                  <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                    <Video size={25} />
                  </span>
                  <h3 className="font-display mt-4 text-lg font-extrabold text-ink">
                    {myVideosOnly ? "Your library is just getting started" : "No lessons match this view"}
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                    {myVideosOnly ? "Share a lesson with your peers and help someone else understand a topic." : "Try another department or search term, or share the first lesson here."}
                  </p>
                  <PrimaryButton className="mt-5" onClick={() => setUploadOpen(true)}>
                    <Plus size={16} /> Share a lesson
                  </PrimaryButton>
                </div>
              )}
            </section>

            <footer className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-200/70 pt-5 text-xs text-slate-400 sm:flex-row">
              <span>Learning is better when it’s shared.</span>
              <button className="inline-flex items-center gap-1.5 font-bold text-slate-500 hover:text-brand-600 lg:hidden" onClick={signOut}>
                <LogOut size={14} /> Sign out
              </button>
              <span>AKNU Learning · {new Date().getFullYear()}</span>
            </footer>
          </div>
        </main>
      </div>

      {uploadOpen && (
        <UploadModal
          onClose={() => setUploadOpen(false)}
          onUploaded={(message) => {
            setUploadOpen(false);
            notify(message);
            loadDashboard();
          }}
          user={user}
        />
      )}
      {selectedVideo && (
        <VideoModal
          onClose={() => setSelectedVideo(null)}
          onDeleted={() => {
            setSelectedVideo(null);
            notify("Lesson deleted.");
            loadDashboard();
          }}
          onNotice={notify}
          user={user}
          video={selectedVideo}
        />
      )}
      <AiTutorDrawer open={chatOpen} onClose={() => setChatOpen(false)} onOpen={() => setChatOpen(true)} user={user} />
    </div>
  );
}

function SidebarButton({ active = false, icon: Icon, label, onClick, sublabel }) {
  return (
    <button
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
        active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-50 hover:text-ink"
      }`}
      onClick={onClick}
      type="button"
    >
      {Icon && <Icon className={active ? "text-brand-600" : "text-slate-400"} size={17} />}
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-extrabold">{label}</span>
        {sublabel && <span className="mt-0.5 block truncate text-[10px] text-slate-400">{sublabel}</span>}
      </span>
      {active && <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />}
    </button>
  );
}

function Avatar({ user, size = "h-8 w-8" }) {
  const initials = (user?.fullName || "Student")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return <span className={`grid ${size} shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-brand-700 text-[10px] font-extrabold text-white`}>{initials}</span>;
}

function StatCard({ icon: Icon, label, value, tint }) {
  return (
    <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_4px_18px_rgba(29,42,75,0.035)]">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tint}`}><Icon size={19} /></span>
      <span>
        <span className="block text-[11px] font-bold text-slate-500">{label}</span>
        <span className="font-display mt-0.5 block text-xl font-extrabold text-ink">{value}</span>
      </span>
    </div>
  );
}

function VideoSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
      <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
      <div className="mt-4 h-3 w-1/3 animate-pulse rounded bg-slate-100" />
      <div className="mt-3 h-4 w-4/5 animate-pulse rounded bg-slate-100" />
      <div className="mt-3 h-3 w-2/3 animate-pulse rounded bg-slate-100" />
    </div>
  );
}

function youtubeId(url) {
  return String(url || "").match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/)?.[1] || null;
}

function videoEmbed(url) {
  const safeUrl = String(url || "").trim();
  const yt = youtubeId(safeUrl);
  if (yt) return { type: "embed", src: `https://www.youtube.com/embed/${yt}`, thumbnail: `https://img.youtube.com/vi/${yt}/hqdefault.jpg` };
  const drive = safeUrl.match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1];
  if (drive) return { type: "embed", src: `https://drive.google.com/file/d/${drive}/preview`, thumbnail: `https://drive.google.com/thumbnail?id=${drive}&sz=w400` };
  if (/\.(mp4|webm|ogg|m4v|mov)(\?|#|$)/i.test(safeUrl) || safeUrl.toLowerCase().includes("/uploads/")) {
    return { type: "video", src: safeUrl, thumbnail: null };
  }
  return { type: "embed", src: safeUrl, thumbnail: null };
}

function VideoCard({ video, isMine, onOpen }) {
  const media = videoEmbed(video.videoUrl);
  return (
    <button
      className="group overflow-hidden rounded-2xl border border-slate-100 bg-white text-left shadow-[0_5px_22px_rgba(29,42,75,0.045)] transition hover:-translate-y-1 hover:shadow-soft"
      onClick={onOpen}
      type="button"
    >
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-[#e9e9ff] via-[#f0eaff] to-[#e7f8ff]">
        {media.thumbnail ? (
          <img alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" src={media.thumbnail} />
        ) : (
          <div className="relative flex h-full items-center justify-center overflow-hidden">
            <span className="absolute -right-8 -top-14 h-44 w-44 rounded-full bg-white/45" />
            <span className="absolute -bottom-20 -left-8 h-44 w-44 rounded-full bg-brand-200/50" />
            <div className="relative grid h-16 w-16 place-items-center rounded-2xl border border-white/80 bg-white/75 text-brand-600 shadow-lg backdrop-blur-sm">
              <Play fill="currentColor" size={24} />
            </div>
            <span className="absolute bottom-3 left-4 text-[11px] font-extrabold uppercase tracking-[0.15em] text-brand-700/70">
              {video.subject || "Shared lesson"}
            </span>
          </div>
        )}
        <span className="absolute right-3 top-3 rounded-full bg-ink/75 px-2.5 py-1 text-[10px] font-extrabold text-white backdrop-blur">
          {video.department || "Campus"}
        </span>
        {isMine && <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-extrabold text-brand-700">YOUR UPLOAD</span>}
        <span className="absolute bottom-3 right-3 grid h-9 w-9 translate-y-2 place-items-center rounded-full bg-white text-brand-600 opacity-0 shadow-lg transition group-hover:translate-y-0 group-hover:opacity-100">
          <Play fill="currentColor" size={14} />
        </span>
      </div>
      <div className="p-4">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-violet-50 px-2 py-1 text-[10px] font-extrabold text-brand-700">{video.subject || "General"}</span>
          <span className="text-[10px] text-slate-400">{video.viewCount || 0} views</span>
        </div>
        <h3 className="font-display mt-3 line-clamp-2 min-h-[44px] text-[15px] font-extrabold leading-5 text-ink group-hover:text-brand-700">
          {video.title || "Untitled lesson"}
        </h3>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="flex min-w-0 items-center gap-2">
            <Avatar user={{ fullName: video.uploaderName || "Peer" }} size="h-7 w-7" />
            <span className="truncate text-[11px] font-bold text-slate-600">{video.uploaderName || "AKNU learner"}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-slate-400">
            <Clock3 size={12} /> {formatDate(video.uploadDate)}
          </span>
        </div>
      </div>
    </button>
  );
}

function ModalFrame({ children, onClose, wide = false }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div aria-modal="true" className={`custom-scrollbar relative max-h-[92vh] w-full overflow-y-auto rounded-3xl bg-white shadow-2xl ${wide ? "max-w-4xl" : "max-w-2xl"}`} role="dialog">
        {children}
      </div>
    </div>
  );
}

function UploadModal({ onClose, onUploaded, user }) {
  const [type, setType] = useState("link");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleUpload(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const values = {
      title: String(form.get("title")).trim(),
      description: String(form.get("description") || "").trim(),
      department: form.get("department"),
      subject: String(form.get("subject")).trim(),
      studentRollNumber: user.rollNumber,
    };
    try {
      if (type === "link") {
        await apiRequest("/videos/upload", {
          method: "POST",
          body: JSON.stringify({ ...values, videoUrl: String(form.get("videoUrl")).trim() }),
        });
      } else {
        const file = form.get("file");
        if (!(file instanceof File) || !file.size) throw new Error("Choose a video file to upload.");
        const payload = new FormData();
        Object.entries(values).forEach(([key, value]) => payload.append(key, value));
        payload.append("file", file);
        await apiRequest("/videos/upload-file", { method: "POST", body: payload });
      }
      onUploaded("Your lesson is now shared with the community.");
    } catch (requestError) {
      setError(requestError.message || "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalFrame onClose={onClose}>
      <div className="flex items-start justify-between border-b border-slate-100 px-5 py-5 sm:px-7">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-brand-600">Contribute to the community</p>
          <h2 className="font-display mt-1 text-xl font-extrabold text-ink">Share a lesson</h2>
          <p className="mt-1 text-xs text-slate-500">Help another student see a topic in a new way.</p>
        </div>
        <button aria-label="Close upload dialog" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={onClose}>
          <X size={19} />
        </button>
      </div>
      <form className="space-y-4 p-5 sm:p-7" onSubmit={handleUpload}>
        <Alert>{error}</Alert>
        <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
          <button className={`rounded-lg py-2.5 text-xs font-extrabold ${type === "link" ? "bg-white text-ink shadow-sm" : "text-slate-500"}`} onClick={() => setType("link")} type="button">
            Video link
          </button>
          <button className={`rounded-lg py-2.5 text-xs font-extrabold ${type === "file" ? "bg-white text-ink shadow-sm" : "text-slate-500"}`} onClick={() => setType("file")} type="button">
            Upload a file
          </button>
        </div>
        <FormField label="Lesson title" maxLength={150} name="title" placeholder="What will learners discover?" required />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-700">Department</span>
            <select className="focus-ring w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm" defaultValue={departmentCode(user.department) || "CSE"} name="department" required>
              {DEPARTMENTS.map((item) => <option key={item} value={item}>{item} · {DEPARTMENT_NAMES[item]}</option>)}
            </select>
          </label>
          <FormField label="Subject" maxLength={100} name="subject" placeholder="e.g. Data structures" required />
        </div>
        <label className="block">
          <span className="mb-2 block text-xs font-bold text-slate-700">Description <span className="font-medium text-slate-400">· optional</span></span>
          <textarea className="focus-ring min-h-20 w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm placeholder:text-slate-400" maxLength={1200} name="description" placeholder="Add context about this lesson..." />
        </label>
        {type === "link" ? (
          <FormField label="Video URL" name="videoUrl" placeholder="https://youtube.com/watch?v=..." required type="url" />
        ) : (
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-700">Video file</span>
            <span className="flex cursor-pointer flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-7 text-center transition hover:border-brand-300 hover:bg-brand-50/50">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-brand-600 shadow-sm"><Upload size={19} /></span>
              <span className="mt-3 text-sm font-bold text-slate-700">Choose a video from your device</span>
              <span className="mt-1 text-xs text-slate-400">MP4, WebM, MOV, or another supported video file</span>
              <input accept="video/*" className="sr-only" name="file" required type="file" />
            </span>
          </label>
        )}
        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <OutlineButton onClick={onClose} type="button">Cancel</OutlineButton>
          <PrimaryButton disabled={busy} type="submit">
            {busy ? <LoaderCircle className="animate-spin" size={16} /> : <Upload size={16} />}
            Share lesson
          </PrimaryButton>
        </div>
      </form>
    </ModalFrame>
  );
}

function VideoModal({ video: initialVideo, user, onClose, onDeleted, onNotice }) {
  const [video, setVideo] = useState(initialVideo);
  const [comments, setComments] = useState([]);
  const [likeCount, setLikeCount] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [busy, setBusy] = useState(true);
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const media = videoEmbed(video.videoUrl);
  const canDelete =
    user.role === "ROLE_ADMIN" ||
    (video.uploaderId && Number(video.uploaderId) === Number(user.studentId));

  useEffect(() => {
    let active = true;
    const likeCheckPromise = user?.rollNumber
      ? apiRequest(`/videos/${initialVideo.id}/likes/check?studentRollNumber=${encodeURIComponent(user.rollNumber)}`).catch(() => null)
      : Promise.resolve(null);
    Promise.all([
      apiRequest(`/videos/${initialVideo.id}`),
      apiRequest(`/videos/${initialVideo.id}/comments`),
      apiRequest(`/videos/${initialVideo.id}/likes`),
      likeCheckPromise,
    ])
      .then(([details, commentResult, likeResult, likeCheck]) => {
        if (!active) return;
        if (details.video) setVideo(details.video);
        setComments(commentResult.comments || []);
        setLikeCount(Number(likeResult.count || 0));
        setHasLiked(Boolean(likeCheck?.hasLiked));
      })
      .catch((requestError) => {
        if (active) setCommentError(requestError.message || "Could not load all lesson details.");
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [initialVideo.id]);

  async function addComment(event) {
    event.preventDefault();
    if (!commentText.trim()) return;
    setSending(true);
    setCommentError("");
    try {
      const result = await apiRequest(`/videos/${video.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ commentText: commentText.trim() }),
      });
      setComments((current) => [result.comment, ...current]);
      setCommentText("");
      onNotice("Your comment was added.");
    } catch (requestError) {
      setCommentError(requestError.message || "Could not add comment.");
    } finally {
      setSending(false);
    }
  }

  async function likeVideo() {
    if (hasLiked) {
      onNotice("You already liked this lesson.");
      return;
    }
    try {
      await apiRequest(`/videos/${video.id}/likes`, { method: "POST" });
      setLikeCount((current) => current + 1);
      setHasLiked(true);
      onNotice("You liked this lesson.");
    } catch (requestError) {
      onNotice(requestError.message || "Could not like this lesson.");
    }
  }

  async function deleteVideo() {
    if (!window.confirm("Delete this lesson? This cannot be undone.")) return;
    setDeleting(true);
    try {
      await apiRequest(`/videos/${video.id}`, { method: "DELETE" });
      onDeleted();
    } catch (requestError) {
      onNotice(requestError.message || "Could not delete the lesson.");
      setDeleting(false);
    }
  }

  return (
    <ModalFrame onClose={onClose} wide>
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><Play fill="currentColor" size={16} /></span>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-brand-600">Peer lesson</p>
            <h2 className="font-display max-w-[55vw] truncate text-sm font-extrabold text-ink sm:max-w-xl">{video.title}</h2>
          </div>
        </div>
        <button aria-label="Close lesson" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100" onClick={onClose}><X size={19} /></button>
      </div>
      <div className="grid lg:grid-cols-[1.35fr_.8fr]">
        <div className="border-b border-slate-100 p-4 sm:p-6 lg:border-b-0 lg:border-r">
          <div className="aspect-video overflow-hidden rounded-2xl bg-slate-950">
            {media.src ? (
              media.type === "video" ? (
                <video className="h-full w-full" controls playsInline preload="metadata" src={media.src}>
                  Your browser does not support video playback.
                </video>
              ) : (
                <iframe
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="h-full w-full border-0"
                  src={media.src}
                  title={video.title || "Lesson video"}
                />
              )
            ) : (
              <div className="grid h-full place-items-center text-sm text-white/70">This lesson has no playable video URL.</div>
            )}
          </div>
          <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-md bg-brand-50 px-2.5 py-1 text-[10px] font-extrabold text-brand-700">{video.department}</span>
                <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-extrabold text-slate-600">{video.subject}</span>
              </div>
              <h3 className="font-display mt-3 text-xl font-extrabold text-ink">{video.title}</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-500">{video.description || "No description was added for this lesson."}</p>
            </div>
            <div className="flex items-center gap-2">
              <OutlineButton
                className={`!px-3 ${hasLiked ? "!border-rose-200 !bg-rose-50 !text-rose-600" : ""}`}
                onClick={likeVideo}
              >
                <Heart fill={hasLiked ? "currentColor" : "none"} size={15} /> {likeCount}
              </OutlineButton>
              {canDelete && (
                <button aria-label="Delete lesson" className="grid h-10 w-10 place-items-center rounded-xl border border-rose-100 text-rose-500 hover:bg-rose-50" disabled={deleting} onClick={deleteVideo}>
                  {deleting ? <LoaderCircle className="animate-spin" size={16} /> : <Trash2 size={16} />}
                </button>
              )}
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
            <Avatar user={{ fullName: video.uploaderName || "AKNU learner" }} size="h-9 w-9" />
            <div>
              <p className="text-xs font-extrabold text-slate-700">{video.uploaderName || "AKNU learner"}</p>
              <p className="mt-0.5 text-[10px] text-slate-400">{formatDate(video.uploadDate)} · {video.viewCount || 0} views</p>
            </div>
          </div>
        </div>
        <aside className="flex min-h-[430px] flex-col p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-extrabold text-ink">Discussion</h3>
              <p className="mt-0.5 text-xs text-slate-500">{comments.length} comments</p>
            </div>
            <MessageCircle className="text-brand-500" size={19} />
          </div>
          {commentError && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{commentError}</p>}
          <div className="custom-scrollbar mt-4 flex-1 space-y-4 overflow-y-auto pr-1">
            {busy ? (
              <div className="flex items-center gap-2 py-4 text-xs text-slate-500"><LoaderCircle className="animate-spin" size={15} /> Loading discussion…</div>
            ) : comments.length ? (
              comments.map((comment, index) => (
                <article className="flex gap-2.5" key={comment.id || `${comment.commentDate}-${index}`}>
                  <Avatar user={{ fullName: comment.uploaderName || comment.student?.fullName || "Learner" }} size="h-8 w-8" />
                  <div className="min-w-0 flex-1 rounded-xl bg-slate-50 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[11px] font-extrabold text-slate-700">{comment.uploaderName || comment.student?.fullName || "Learner"}</p>
                      <span className="shrink-0 text-[9px] text-slate-400">{formatDate(comment.commentDate)}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-600">{comment.commentText}</p>
                  </div>
                </article>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center">
                <MessageCircle className="mx-auto text-slate-300" size={22} />
                <p className="mt-2 text-xs font-bold text-slate-500">Start the conversation</p>
                <p className="mt-1 text-[11px] text-slate-400">Share a question or a helpful thought.</p>
              </div>
            )}
          </div>
          {user.role === "ROLE_STUDENT" && (
            <form className="mt-4 border-t border-slate-100 pt-4" onSubmit={addComment}>
              <label className="sr-only" htmlFor="comment">Add a comment</label>
              <div className="flex items-end gap-2">
                <textarea
                  className="focus-ring min-h-11 flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-xs placeholder:text-slate-400"
                  id="comment"
                  maxLength={1000}
                  onChange={(event) => setCommentText(event.target.value)}
                  placeholder="Add to the discussion..."
                  value={commentText}
                />
                <button aria-label="Send comment" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50" disabled={sending || !commentText.trim()} type="submit">
                  {sending ? <LoaderCircle className="animate-spin" size={17} /> : <Send size={16} />}
                </button>
              </div>
            </form>
          )}
        </aside>
      </div>
    </ModalFrame>
  );
}

const CHAT_DRAWER_MIN_WIDTH = 360;
const CHAT_DRAWER_MAX_WIDTH = 960;

function AiTutorDrawer({ open, onClose, onOpen, user }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [error, setError] = useState("");
  const [drawerWidth, setDrawerWidth] = useState(470);
  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);
  const hasOpened = useRef(false);
  const resizeStart = useRef(null);

  function getMaxDrawerWidth() {
    return Math.max(CHAT_DRAWER_MIN_WIDTH, Math.min(CHAT_DRAWER_MAX_WIDTH, window.innerWidth - 24));
  }

  function resizeByKeyboard(event) {
    const maxWidth = getMaxDrawerWidth();
    const step = event.shiftKey ? 40 : 16;
    let nextWidth;

    switch (event.key) {
      case "ArrowLeft":
        nextWidth = drawerWidth + step;
        break;
      case "ArrowRight":
        nextWidth = drawerWidth - step;
        break;
      case "Home":
        nextWidth = CHAT_DRAWER_MIN_WIDTH;
        break;
      case "End":
        nextWidth = maxWidth;
        break;
      default:
        return;
    }

    event.preventDefault();
    setDrawerWidth(Math.max(CHAT_DRAWER_MIN_WIDTH, Math.min(maxWidth, nextWidth)));
  }

  useEffect(() => {
    if (open && !hasOpened.current) {
      hasOpened.current = true;
      setMessages([
        {
          role: "assistant",
          content: `Hi ${firstName(user.fullName)}! 👋 I’m your AI study partner. Ask me about a topic, or upload a PDF or image and we can explore it together.`,
        },
      ]);
    }
  }, [open, user.fullName]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function sendQuestion(question = input) {
    const text = question.trim();
    if (!text || busy) return;
    setInput("");
    setError("");
    setMessages((current) => [...current, { role: "user", content: text }]);
    setBusy(true);
    try {
      const result = await apiRequest("/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          userId: user.studentId || user.id,
          question: text,
          subject: "General",
        }),
      });
      const answer = result.response || result.answer || result.content;
      if (!answer) throw new Error("The AI service returned an empty response.");
      setMessages((current) => [...current, { role: "assistant", content: answer }]);
    } catch (requestError) {
      setError(requestError.message || "The AI tutor could not respond. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadStudyFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      setError("Choose a PDF or image file.");
      return;
    }
    const userId = user.studentId || user.id;
    if (!userId) {
      setError("Your account ID is missing. Sign out and sign in again before uploading.");
      return;
    }
    setError("");
    setUploadBusy(true);
    const form = new FormData();
    form.append("file", file);
    form.append("userId", userId);
    form.append("subject", "General");
    try {
      const endpoint = file.type === "application/pdf" ? "/ai/upload/pdf" : "/ai/upload/image";
      const result = await apiRequest(endpoint, { method: "POST", body: form });
      const message = result.message || `${file.name} is ready for questions.`;
      setMessages((current) => [...current, { role: "assistant", content: message }]);
    } catch (requestError) {
      setError(requestError.message || "Could not process this study file.");
    } finally {
      setUploadBusy(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          aria-label="Open AI study partner"
          className="fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-600 to-violet-600 px-4 py-3.5 text-sm font-extrabold text-white shadow-xl shadow-brand-700/25 transition hover:-translate-y-1"
          onClick={onOpen}
        >
          <Sparkles size={18} /> Ask AI tutor
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-[60] flex justify-end bg-ink/35 backdrop-blur-[2px]" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
          <section aria-label="AI study partner" aria-modal="true" className="relative flex h-full max-w-full flex-col border-l border-slate-200 bg-[#fbfbfe] shadow-2xl" role="dialog" style={{ width: `${drawerWidth}px`, maxWidth: "100vw" }}>
            <div
              aria-label={`Resize chatbot width, currently ${drawerWidth} pixels`}
              aria-orientation="vertical"
              aria-valuemax={getMaxDrawerWidth()}
              aria-valuemin={CHAT_DRAWER_MIN_WIDTH}
              aria-valuenow={drawerWidth}
              className="group absolute -left-2 top-0 z-10 hidden h-full w-4 cursor-col-resize touch-none items-center justify-center focus-visible:outline-none sm:flex"
              onKeyDown={resizeByKeyboard}
              onPointerCancel={() => { resizeStart.current = null; }}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                resizeStart.current = { pointerX: event.clientX, width: drawerWidth };
              }}
              onPointerMove={(event) => {
                if (!resizeStart.current) return;
                const maxWidth = getMaxDrawerWidth();
                const nextWidth = resizeStart.current.width + resizeStart.current.pointerX - event.clientX;
                setDrawerWidth(Math.max(CHAT_DRAWER_MIN_WIDTH, Math.min(maxWidth, nextWidth)));
              }}
              onPointerUp={() => { resizeStart.current = null; }}
              role="separator"
              tabIndex={0}
              title="Drag left to widen, or use the arrow keys"
            >
              <span className="h-12 w-1 rounded-full bg-slate-300 transition group-hover:bg-brand-500 group-focus-visible:bg-brand-600" />
            </div>
            <header className="flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-md shadow-brand-500/20"><Sparkles size={19} /></span>
                <div>
                  <h2 className="font-display text-sm font-extrabold text-ink">AI study partner</h2>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Ask about your materials or the web</p>
                </div>
              </div>
              <button aria-label="Close AI tutor" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100" onClick={onClose}><X size={19} /></button>
            </header>
            <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5">
              <div className="mx-auto max-w-[290px] rounded-full bg-violet-50 px-3 py-1.5 text-center text-[10px] font-bold text-brand-700">
                Grounded in your uploaded study materials
              </div>
              {messages.map((message, index) => (
                <div className={`flex gap-2.5 ${message.role === "user" ? "justify-end" : "justify-start"}`} key={`${message.role}-${index}`}>
                  {message.role === "assistant" && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-600"><Sparkles size={15} /></span>}
                  <div className={`max-w-[84%] rounded-2xl px-3.5 py-3 text-xs leading-5 ${
                    message.role === "user" ? "rounded-br-md bg-brand-600 text-white" : "rounded-bl-md border border-slate-100 bg-white text-slate-700 shadow-sm"
                  }`}>
                    {message.role === "assistant" ? (
                      <div className="chat-markdown">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
                      </div>
                    ) : message.content}
                  </div>
                  {message.role === "user" && <Avatar user={user} size="h-8 w-8" />}
                </div>
              ))}
              {messages.length === 1 && (
                <div className="ml-10 mt-5">
                  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">Try asking</p>
                  {[
                    "Explain a difficult concept in simple terms",
                    "Help me revise with three quick questions",
                  ].map((prompt) => (
                    <button className="mb-2 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-[11px] font-semibold text-slate-600 transition hover:border-brand-200 hover:text-brand-700" key={prompt} onClick={() => sendQuestion(prompt)}>
                      {prompt} <ArrowRight className="float-right mt-0.5" size={13} />
                    </button>
                  ))}
                </div>
              )}
              {(busy || uploadBusy) && (
                <div className="ml-10 flex items-center gap-2 text-xs font-medium text-slate-500">
                  <LoaderCircle className="animate-spin text-brand-500" size={15} />
                  {uploadBusy ? "Reading your file…" : "Thinking through your question…"}
                </div>
              )}
              <div ref={bottomRef} />
            </div>
            <div className="border-t border-slate-100 bg-white p-4 sm:p-5">
              {error && <p className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</p>}
              <form className="rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-50" onSubmit={(event) => { event.preventDefault(); sendQuestion(); }}>
                <textarea
                  className="max-h-28 min-h-11 w-full resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-slate-400"
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      sendQuestion();
                    }
                  }}
                  placeholder="Ask your study partner..."
                  value={input}
                />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <input accept="application/pdf,image/*" className="hidden" onChange={uploadStudyFile} ref={fileInputRef} type="file" />
                    <button className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[10px] font-bold text-slate-500 hover:bg-white hover:text-brand-700" disabled={uploadBusy} onClick={() => fileInputRef.current?.click()} type="button">
                      {uploadBusy ? <LoaderCircle className="animate-spin" size={14} /> : <FileImage size={14} />}
                      Add PDF or image
                    </button>
                  </div>
                  <button aria-label="Send question" className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white transition hover:bg-brand-700 disabled:opacity-50" disabled={busy || !input.trim()} type="submit">
                    <Send size={15} />
                  </button>
                </div>
              </form>
              <p className="mt-2 text-center text-[9px] leading-4 text-slate-400">AI can make mistakes. Check important information with your course materials.</p>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function AdminPage() {
  const { user, setUser } = useSession();
  const navigate = useNavigate();
  const [tab, setTab] = useState("students");
  const [students, setStudents] = useState([]);
  const [videos, setVideos] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  async function loadAdminData() {
    setBusy(true);
    setError("");
    try {
      const [studentResult, videoResult] = await Promise.all([
        apiRequest("/admin/students"),
        apiRequest("/admin/videos"),
      ]);
      setStudents(studentResult.students || []);
      setVideos(videoResult.videos || []);
    } catch (requestError) {
      setError(requestError.message || "Could not load administration data.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  async function deleteRecord(kind, id, label) {
    if (!window.confirm(`Delete ${label}? This action cannot be undone.`)) return;
    try {
      await apiRequest(`/admin/${kind}/${id}`, { method: "DELETE" });
      setNotice(`${label} deleted.`);
      window.setTimeout(() => setNotice(""), 3500);
      if (kind === "students") setStudents((current) => current.filter((student) => student.id !== id));
      else setVideos((current) => current.filter((video) => video.id !== id));
    } catch (requestError) {
      setError(requestError.message || `Could not delete ${label}.`);
    }
  }

  function signOut() {
    clearSession();
    setUser(null);
    navigate("/", { replace: true });
  }

  const filteredStudents = students.filter((student) =>
    [student.fullName, student.rollNumber, student.department, student.email]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(query.trim().toLowerCase())),
  );
  const filteredVideos = videos.filter((video) =>
    [video.title, video.subject, video.department, video.uploaderName]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(query.trim().toLowerCase())),
  );

  return (
    <div className="min-h-screen bg-[#f5f6fb]">
      <header className="border-b border-slate-200/70 bg-white px-5 py-4 sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Brand />
            <span className="hidden h-8 w-px bg-slate-200 sm:block" />
            <span className="hidden items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-700 sm:inline-flex">
              <ShieldCheck size={13} /> Admin console
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 sm:flex">
              <Avatar user={user} />
              <span className="text-xs font-bold text-slate-700">{user.fullName}</span>
            </div>
            <button className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50" onClick={signOut}>
              <LogOut size={15} /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-brand-600">Platform operations</p>
            <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-ink">Administration</h1>
            <p className="mt-1.5 text-sm text-slate-500">Manage student accounts and shared lessons.</p>
          </div>
          <button className="inline-flex items-center gap-2 self-start rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-600 ring-1 ring-slate-200 hover:text-brand-600 sm:self-auto" onClick={loadAdminData}>
            <LoaderCircle className={busy ? "animate-spin" : ""} size={15} /> Refresh data
          </button>
        </div>
        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          <StatCard icon={Users} label="Registered students" value={students.length} tint="bg-emerald-50 text-emerald-600" />
          <StatCard icon={Video} label="Shared videos" value={videos.length} tint="bg-violet-50 text-brand-600" />
          <StatCard icon={MessageCircle} label="Total student activity" value={students.reduce((total, student) => total + Number(student.activityCount || 0), 0)} tint="bg-sky-50 text-sky-600" />
        </section>
        <section className="mt-7 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_5px_25px_rgba(29,42,75,0.04)]">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
              {[
                ["students", "Students"],
                ["videos", "Videos"],
              ].map(([value, label]) => (
                <button className={`rounded-lg px-4 py-2 text-xs font-extrabold ${tab === value ? "bg-white text-ink shadow-sm" : "text-slate-500"}`} key={value} onClick={() => { setTab(value); setQuery(""); }}>
                  {label} <span className="ml-1 text-slate-400">{value === "students" ? students.length : videos.length}</span>
                </button>
              ))}
            </div>
            <label className="relative block w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input className="focus-ring w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs placeholder:text-slate-400" onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${tab}...`} value={query} />
            </label>
          </div>
          {notice && <p className="mx-5 mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 sm:mx-6">{notice}</p>}
          {error && <p className="mx-5 mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 sm:mx-6">{error}</p>}
          {busy ? (
            <div className="flex items-center justify-center gap-2 px-5 py-20 text-sm text-slate-500"><LoaderCircle className="animate-spin text-brand-500" size={18} /> Loading records…</div>
          ) : tab === "students" ? (
            <div className="custom-scrollbar overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400">
                  <tr><th className="px-6 py-3.5">Student</th><th className="px-5 py-3.5">Department</th><th className="px-5 py-3.5">Activity</th><th className="px-5 py-3.5">Joined</th><th className="px-5 py-3.5 text-right">Manage</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => (
                    <tr className="hover:bg-slate-50/70" key={student.id}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3"><Avatar user={{ fullName: student.fullName }} /><div><p className="text-xs font-extrabold text-slate-700">{student.fullName}</p><p className="mt-1 text-[10px] text-slate-400">{student.rollNumber} · {student.email}</p></div></div>
                      </td>
                      <td className="px-5 py-4"><span className="rounded-md bg-brand-50 px-2 py-1 text-[10px] font-extrabold text-brand-700">{student.department}</span></td>
                      <td className="px-5 py-4 text-xs font-bold text-slate-600">{student.activityCount ?? 0}</td>
                      <td className="px-5 py-4 text-xs text-slate-500">{formatDate(student.registrationDate)}</td>
                      <td className="px-5 py-4 text-right"><button aria-label={`Delete ${student.fullName}`} className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={() => deleteRecord("students", student.id, student.fullName)}><Trash2 size={15} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!filteredStudents.length && <EmptyTable label="No students found." />}
            </div>
          ) : (
            <div className="custom-scrollbar overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400">
                  <tr><th className="px-6 py-3.5">Lesson</th><th className="px-5 py-3.5">Department</th><th className="px-5 py-3.5">Contributor</th><th className="px-5 py-3.5">Uploaded</th><th className="px-5 py-3.5 text-right">Manage</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredVideos.map((video) => (
                    <tr className="hover:bg-slate-50/70" key={video.id}>
                      <td className="px-6 py-4"><p className="max-w-xs truncate text-xs font-extrabold text-slate-700">{video.title}</p><p className="mt-1 text-[10px] text-slate-400">{video.subject}</p></td>
                      <td className="px-5 py-4"><span className="rounded-md bg-brand-50 px-2 py-1 text-[10px] font-extrabold text-brand-700">{video.department}</span></td>
                      <td className="px-5 py-4 text-xs font-semibold text-slate-600">{video.uploaderName || "—"}</td>
                      <td className="px-5 py-4 text-xs text-slate-500">{formatDate(video.uploadDate)}</td>
                      <td className="px-5 py-4 text-right"><button aria-label={`Delete ${video.title}`} className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={() => deleteRecord("videos", video.id, video.title)}><Trash2 size={15} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!filteredVideos.length && <EmptyTable label="No videos found." />}
            </div>
          )}
          <div className="border-t border-slate-100 px-6 py-3 text-[10px] text-slate-400">
            Showing {tab === "students" ? filteredStudents.length : filteredVideos.length} {tab}
          </div>
        </section>
      </main>
    </div>
  );
}

function EmptyTable({ label }) {
  return <p className="px-6 py-12 text-center text-sm text-slate-500">{label}</p>;
}

function firstName(name) {
  return String(name || "learner").trim().split(/\s+/)[0] || "learner";
}

function formatDate(value) {
  if (!value) return "Recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function departmentCode(value) {
  const department = String(value || "").trim().toUpperCase();
  if (department.startsWith("MECH")) return "MECH";
  if (department.startsWith("CIVIL")) return "CIVIL";
  return DEPARTMENTS.includes(department) ? department : null;
}

export default App;
