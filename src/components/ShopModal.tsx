import { useState } from 'react';
import { Coins, Heart, Lightbulb, Scissors, ShoppingBag, Sparkles, X } from 'lucide-react';
import { SHOP_ITEMS, purchaseShopItem, type Inventory, type ShopItemId } from '../game/gamification';
import { soundEngine } from '../game/sound';

interface ShopModalProps {
  coins: number;
  inventory: Inventory;
  onPurchase: (nextCoins: number, nextInventory: Inventory) => void;
  onClose: () => void;
}

export function ShopModal({ coins, inventory, onPurchase, onClose }: ShopModalProps) {
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleBuy = (id: ShopItemId) => {
    const res = purchaseShopItem(coins, inventory, id);
    if (res.ok) {
      soundEngine.playCorrect();
      onPurchase(res.coins, res.inventory);
    } else {
      soundEngine.playWrong();
    }
    setFeedback({ ok: res.ok, text: res.message });
  };

  const renderIcon = (id: ShopItemId) => {
    if (id === 'hints_pack') return <Lightbulb className="w-5 h-5 text-[#FBBF24]" />;
    if (id === 'extra_life') return <Heart className="w-5 h-5 text-[#FB7185]" />;
    if (id === 'elim_pack') return <Scissors className="w-5 h-5 text-[#60A5FA]" />;
    return <Sparkles className="w-5 h-5 text-[#A78BFA]" />;
  };

  const getOwnedCount = (id: ShopItemId) => {
    if (id === 'hints_pack') return inventory.hints;
    if (id === 'extra_life') return inventory.extraLives;
    if (id === 'elim_pack') return inventory.eliminations;
    return inventory.xpBoosts;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-title"
    >
      <div className="w-full max-w-lg glass-panel rounded-2xl p-6 max-h-[90vh] overflow-y-auto animate-panel-enter">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#FBBF24]" />
            <h2 id="shop-title" className="font-display text-xl font-bold text-white">
              متجر الأدوات
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D97706]/20 border border-[#FBBF24]/35 text-[#FDE68A] text-sm font-bold tabular-nums">
              <Coins className="w-4 h-4 text-[#FBBF24]" />
              {coins}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المتجر"
              className="w-9 h-9 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-[#CBD5E1] hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-4 rounded-xl px-4 py-2.5 text-sm font-medium border animate-panel-enter ${
              feedback.ok
                ? 'bg-[#059669]/15 border-[#10B981]/40 text-[#6EE7B7]'
                : 'bg-[#DC2626]/15 border-[#EF4444]/40 text-[#FCA5A5]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {SHOP_ITEMS.map((item) => {
            const canAfford = coins >= item.priceCoins;
            return (
              <div key={item.id} className="glass-subtle rounded-xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-lg bg-white/8 flex items-center justify-center">
                      {renderIcon(item.id)}
                    </div>
                    <span className="text-[11px] font-semibold text-[#94A3B8] tabular-nums">
                      لديك: {getOwnedCount(item.id)}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-white">{item.title}</h3>
                  <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">{item.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleBuy(item.id)}
                  className={`min-h-[42px] w-full rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer tabular-nums ${
                    canAfford
                      ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white'
                      : 'bg-white/6 border border-white/10 text-[#94A3B8]'
                  }`}
                >
                  <Coins className="w-3.5 h-3.5 text-[#FBBF24]" />
                  <span>{item.quantityLabel} · {item.priceCoins}</span>
                </button>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-xs text-[#94A3B8] text-center">
          اكسب المزيد من العملات عبر الإجابات الصحيحة، التحدي اليومي، وسلاسل الانتصارات!
        </p>
      </div>
    </div>
  );
}
