import { Link, useLocation } from 'react-router-dom';

const primaryLinks = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/strategies', label: 'Strategies', icon: 'query_stats' },
  { to: '/data-pipeline', label: 'Data Pipeline', icon: 'hub' },
  { to: '/backtesting', label: 'Backtesting', icon: 'history_edu' },
  { to: '/platform-comparison', label: 'Platform Comparison', icon: 'hub' }
];

const secondaryLinks = [
  { label: 'System Metrics', icon: 'memory' },
  { label: 'Settings', icon: 'settings' }
];

export default function AppLayout({ children }) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-surface-dim text-on-surface">
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 flex-col border-r border-[#272a31]/30 bg-[#0b0e14] md:flex">
        <div className="flex items-center gap-3 p-6">
          <div className="flex h-8 w-8 items-center justify-center rounded bg-gradient-to-br from-[#adc6ff] to-[#4d8eff]">
            <span className="material-symbols-outlined text-base text-[#00285d]">account_balance</span>
          </div>
          <div>
            <div className="font-headline text-sm font-bold tracking-tight text-[#adc6ff]">Sovereign Ledger</div>
            <div className="mt-1 font-headline text-[10px] uppercase tracking-[0.22em] text-slate-500">Institutional Grade</div>
          </div>
        </div>

        <nav className="mt-4 flex-1">
          {primaryLinks.map((link) => {
            const active = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center px-6 py-3 text-[10px] font-bold uppercase tracking-[0.2em] transition-all ${
                  active
                    ? 'translate-x-1 border-r-2 border-[#adc6ff] bg-gradient-to-r from-[#adc6ff]/10 to-transparent text-[#adc6ff]'
                    : 'text-slate-500 hover:bg-[#272a31]/50 hover:text-white'
                }`}
              >
                <span className="material-symbols-outlined mr-3 text-base">{link.icon}</span>
                {link.label}
              </Link>
            );
          })}

          {secondaryLinks.map((link) => (
            <button
              key={link.label}
              type="button"
              className="flex w-full items-center px-6 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 transition-all hover:bg-[#272a31]/50 hover:text-white"
            >
              <span className="material-symbols-outlined mr-3 text-base">{link.icon}</span>
              {link.label}
            </button>
          ))}
        </nav>

        <div className="px-4 py-6">
          <button
            type="button"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-[#adc6ff] to-[#4d8eff] px-4 py-3 text-xs font-bold uppercase tracking-[0.2em] text-[#001a42]"
          >
            <span className="material-symbols-outlined text-base">add</span>
            New Strategy
          </button>
        </div>

        <div className="mt-auto border-t border-[#272a31]/30 p-4">
          <button type="button" className="flex w-full items-center gap-3 px-4 py-2 text-left text-xs text-slate-500 hover:text-white">
            <span className="material-symbols-outlined text-sm">help_outline</span>
            Support
          </button>
          <button type="button" className="flex w-full items-center gap-3 px-4 py-2 text-left text-xs text-slate-500 hover:text-white">
            <span className="material-symbols-outlined text-sm">code</span>
            API Docs
          </button>
        </div>
      </aside>

      <main className="min-h-screen md:pl-64">
        <header className="fixed top-0 z-30 flex w-full items-center justify-between border-b border-[#272a31]/20 bg-[#10131a]/75 px-4 py-3 backdrop-blur-xl md:w-[calc(100%-16rem)] md:px-6">
          <div className="flex items-center gap-6">
            <div className="font-headline text-xl font-bold tracking-tight text-[#adc6ff]">QuantSystem</div>
            <div className="relative hidden lg:flex">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">search</span>
              <input
                type="text"
                placeholder="Search signals or entities..."
                className="w-64 rounded-full border-none bg-[#272a31]/40 py-1.5 pl-10 pr-4 text-xs text-on-surface focus:ring-1 focus:ring-[#adc6ff]"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-3 text-slate-400 sm:flex">
              <button type="button" className="rounded p-1.5 hover:bg-[#272a31]">
                <span className="material-symbols-outlined">monitor_heart</span>
              </button>
              <button type="button" className="relative rounded p-1.5 hover:bg-[#272a31]">
                <span className="material-symbols-outlined">notifications</span>
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-surface bg-[#ff5451]" />
              </button>
              <button type="button" className="rounded p-1.5 hover:bg-[#272a31]">
                <span className="material-symbols-outlined">settings</span>
              </button>
            </div>
            <div className="hidden h-8 w-px bg-[#272a31] sm:block" />
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <div className="text-[11px] font-bold leading-none text-on-surface">James Thorne</div>
                <div className="mt-0.5 text-[9px] uppercase tracking-[0.2em] text-slate-500">Chief Investment Officer</div>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#adc6ff]/20 bg-[#1d2026] text-xs font-bold text-[#adc6ff]">
                JT
              </div>
            </div>
          </div>
        </header>

        <div className="px-4 pb-20 pt-24 md:px-6">{children}</div>

        <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-[#272a31]/20 bg-[#10131a]/85 px-6 py-3 backdrop-blur-xl md:hidden">
          {primaryLinks.map((link) => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`flex flex-col items-center gap-1 ${active ? 'text-[#adc6ff]' : 'text-slate-500'}`}
                >
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: active ? '"FILL" 1' : '"FILL" 0' }}>
                    {link.icon}
                  </span>
                  <span className="text-[9px] font-bold tracking-tight">{link.label.split(' ')[0].toUpperCase()}</span>
                </Link>
              );
            })}
        </nav>
      </main>
    </div>
  );
}
