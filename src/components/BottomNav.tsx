import { BarChart3, BookOpen, Calendar, Home, Settings } from 'lucide-react';

export type NavTabId = 'home' | 'library' | 'daily' | 'stats' | 'settings';

interface BottomNavProps {
  active: NavTabId;
  onSelect: (tab: NavTabId) => void;
}

const NAV_ITEMS: { id: NavTabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'library', label: 'المكتبة', icon: BookOpen },
  { id: 'daily', label: 'التحدي اليومي', icon: Calendar },
  { id: 'stats', label: 'الإحصائيات', icon: BarChart3 },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

export function BottomNav({ active, onSelect }: BottomNavProps) {
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#090E1C]/65 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-nav={item.id}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelect(item.id)}
              className={`relative min-h-[62px] px-1 py-2 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                isActive
                  ? 'text-white bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.16),transparent_72%)]'
                  : 'text-[#94A3B8] hover:text-[#E2E8F0]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-4 h-[2.5px] rounded-full bg-gradient-to-l from-[#8B5CF6] to-[#3B82F6]"
                />
              )}
              <Icon className={`w-5 h-5 ${isActive ? 'text-[#A78BFA]' : ''}`} />
              <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
