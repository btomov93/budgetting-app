import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  BrowserRouter,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  ChartNoAxesCombined,
  Layers3,
  Settings as SettingsIcon,
  PieChart,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Sprout,
  ShieldCheck,
} from "lucide-react";
import { api, ApiError } from "./api";
import { ErrorBox, Field, Loading } from "./components";
import {
  Accounts,
  Budgets,
  Categories,
  Dashboard,
  Reports,
  Settings,
  Transactions,
} from "./pages";
import type { User } from "./types";
import "./styles.css";

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 15000 } },
});
function SignIn() {
  const queryClient = useQueryClient();
  const [register, setRegister] = useState(false);
  const csrf = useQuery({
    queryKey: ["csrf"],
    queryFn: () => api<{ registration_enabled: boolean }>("/auth/csrf"),
  });
  const submit = useMutation({
    mutationFn: (data: unknown) =>
      api(register ? "/auth/register" : "/auth/login", "POST", data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["me"] }),
  });
  return (
    <div className="auth-page">
      <div className="auth-story">
        <div className="brand">
          <span>
            <Sprout size={26} />
          </span>
          hearth<span className="brand-dot">.</span>
        </div>
        <div>
          <span className="eyebrow">A LITTLE CLARITY GOES A LONG WAY</span>
          <h1>
            Good things
            <br />
            start with
            <br />
            <em>a little balance.</em>
          </h1>
          <p>
            A calmer place for your money. Track the everyday,
            <br />
            plan for tomorrow, and see the bigger picture.
          </p>
        </div>
        <span className="auth-footer">
          <ShieldCheck size={17} /> Self-hosted. Personal. Yours.
        </span>
      </div>
      <div className="auth-form">
        <div className="form-intro">
          <span className="eyebrow">YOUR PERSONAL FINANCE SPACE</span>
          <h2>{register ? "Make yourself at home." : "Welcome back."}</h2>
          <p>
            {register
              ? "Create your account to start your financial story."
              : "Sign in for a clearer picture of your finances."}
          </p>
        </div>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            submit.mutate(Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          <ErrorBox error={submit.error || csrf.error} />
          <Field label="Username">
            <input
              name="username"
              autoComplete="username"
              pattern="[a-zA-Z0-9_.\-]+"
              minLength={3}
              maxLength={80}
              required
              placeholder="Your username"
            />
          </Field>
          <Field label="Password">
            <input
              name="password"
              type="password"
              minLength={12}
              maxLength={128}
              autoComplete={register ? "new-password" : "current-password"}
              required
              placeholder="At least 12 characters"
            />
          </Field>
          <button
            className="button primary"
            disabled={submit.isPending || !csrf.data}
          >
            {submit.isPending
              ? "Please wait…"
              : register
                ? "Create account"
                : "Sign in"}
          </button>
        </form>
        {csrf.data?.registration_enabled && (
          <button
            className="auth-switch"
            onClick={() => {
              setRegister(!register);
              submit.reset();
            }}
          >
            {register
              ? "Already have an account? Sign in"
              : "New here? Create your account"}
          </button>
        )}
        <p className="auth-privacy">
          Your financial data stays on your own infrastructure.
        </p>
      </div>
    </div>
  );
}
const navigation = [
  ["/", "Dashboard", LayoutDashboard],
  ["/transactions", "Transactions", ArrowLeftRight],
  ["/accounts", "Accounts", Wallet],
  ["/budgets", "Budgets", PieChart],
  ["/categories", "Categories", Layers3],
  ["/reports", "Reports", ChartNoAxesCombined],
  ["/settings", "Settings", SettingsIcon],
] as const;
function App() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const [mobile, setMobile] = useState(false);
  const [dark, setDark] = useState(localStorage.getItem("theme") === "dark");
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => api<User>("/auth/me"),
  });
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);
  const logout = useMutation({
    mutationFn: () => api("/auth/logout", "POST"),
    onSuccess: () => {
      queryClient.clear();
      window.location.assign("/");
    },
  });
  if (me.isPending) return <Loading />;
  if (!me.data)
    return me.error instanceof ApiError && me.error.status === 401 ? (
      <SignIn />
    ) : (
      <div className="connection-error">
        <ErrorBox error={me.error} />
        <button className="button primary" onClick={() => me.refetch()}>
          Retry connection
        </button>
      </div>
    );
  const user = me.data;
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {mobile && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={`sidebar ${mobile ? "open" : ""}`}>
        <LinkBrand />
        <div className="workspace-label">PERSONAL WORKSPACE</div>
        <nav aria-label="Main navigation">
          {navigation.map(([to, label, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setMobile(false)}
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-note">
          <Sprout size={23} />
          <strong>A little progress, every day.</strong>
          <p>Small habits. A brighter financial future.</p>
        </div>
        <div className="sidebar-user">
          <span className="avatar">{user.username[0].toUpperCase()}</span>
          <div>
            <strong>{user.username}</strong>
            <small>Personal account</small>
          </div>
          <button
            className="icon-button"
            aria-label="Sign out"
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
          >
            <LogOut size={18} />
          </button>
        </div>
        <ErrorBox error={logout.error} />
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="actions">
            <button
              className="icon-button mobile-menu"
              aria-label="Toggle navigation"
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <X /> : <Menu />}
            </button>
            <span className="breadcrumb">
              Workspace <span>/</span>{" "}
              <strong>
                {navigation.find(([path]) => path === location.pathname)?.[1] ||
                  "Dashboard"}
              </strong>
            </span>
          </div>
          <div className="actions">
            <span className="local-badge">
              <i />
              Personal finance
            </span>
            <button
              className="icon-button"
              aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <span className="avatar small">
              {user.username[0].toUpperCase()}
            </span>
          </div>
        </header>
        <main id="main">
          <Routes>
            <Route path="/" element={<Dashboard user={user} />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/budgets" element={<Budgets />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/reports" element={<Reports />} />
            <Route
              path="/settings"
              element={
                <Settings
                  user={user}
                  dark={dark}
                  toggle={() => setDark(!dark)}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
function LinkBrand() {
  return (
    <a className="brand" href="/">
      <span>
        <Sprout size={25} />
      </span>
      hearth<span className="brand-dot">.</span>
    </a>
  );
}
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
