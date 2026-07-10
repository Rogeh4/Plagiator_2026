import { Folder, GitCompare } from 'lucide-react';
import ProfileView from './components/ProfileView';
import CompareView from './components/CompareView';
import { useAppStore } from './store/useAppStore';

const tabs = [
  { id: 'profile', label: 'Профиль', icon: Folder },
  { id: 'compare', label: 'Сравнение', icon: GitCompare },
];

export default function App() {
  const activeTab = useAppStore((state) => state.activeTab);
  const setActiveTab = useAppStore((state) => state.setActiveTab);

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-900 text-slate-200">
      <div className="grid h-full w-full grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="flex flex-col border-r border-slate-700 bg-slate-900">
          <div className="border-b border-slate-700 px-4 py-4">
            <div className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">
              Plagiator 2026
            </div>
          </div>
          <nav className="flex flex-1 flex-col gap-2 p-3">
            {tabs.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-3 border px-4 py-3 text-left transition-colors ${
                    isActive
                      ? 'border-blue-500 bg-slate-800 text-slate-100'
                      : 'border-transparent bg-slate-900 text-slate-400 hover:border-slate-700 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <Icon className={isActive ? 'text-emerald-500' : 'text-slate-500'} size={18} />
                  <span className="text-sm font-medium">{label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="flex min-w-0 flex-col bg-slate-800">
          <header className="border-b border-slate-700 px-6 py-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h1 className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">
                  Рабочая зона
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  Базовый каркас для будущих экранов и подкомпонентов
                </p>
              </div>
              <div className="border border-slate-700 bg-slate-900 px-3 py-2 text-xs uppercase tracking-[0.25em] text-slate-400">
                {activeTab === 'profile' ? 'Профиль' : 'Сравнение'}
              </div>
            </div>
          </header>
          <section className="min-h-0 flex-1 overflow-auto p-6">
            {activeTab === 'profile' ? <ProfileView /> : <CompareView />}
          </section>
        </main>
      </div>
    </div>
  );
}
