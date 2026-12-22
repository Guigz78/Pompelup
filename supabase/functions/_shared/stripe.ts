// Pompelup — outils partagés pour les paiements Stripe (fonctions Edge Supabase)
import { createClient } from 'npm:@supabase/supabase-js@2';

// Les packs sont définis côté serveur : le client n'envoie que l'identifiant.
export const PACKS: Record<string, { coins: number; cents: number; name: string }> = {
  p500: { coins: 500, cents: 99, name: '500 jetons Pompelup' },
  p1200: { coins: 1200, cents: 199, name: '1 200 jetons Pompelup' },
  p3000: { coins: 3000, cents: 499, name: '3 000 jetons Pompelup' },
  p6500: { coins: 6500, cents: 999, name: '6 500 jetons Pompelup' },
  // Pass de saison Or (coins = 1 : ligne d'achat, pas des jetons ; encaissé par claim_pass_purchases)
  pass: { coins: 1, cents: 99, name: 'Pass de saison Or — Pompelup' },
};

// Skins mythiques vendus en euros (« season » : en vente seulement à la période indiquée)
export const SKINS: Record<string, { cents: number; name: string; season?: 'noel' }> = {
  croco: { cents: 499, name: 'MC Croco' },
  ampli: { cents: 499, name: 'Big Ampli' },
  facette: { cents: 499, name: 'Lady Facette' },
  stella: { cents: 499, name: 'Stella Nova' },
  rocstar: { cents: 499, name: 'Roc Star' },
  rocknos: { cents: 499, name: 'Rock’n’Os' },
  pharaon: { cents: 499, name: 'Toutankamix' },
  licorne: { cents: 499, name: 'Licornemuse' },
  octo: { cents: 499, name: 'DJ Octobasse' },
  noel: { cents: 399, name: 'Père Noëlectro', season: 'noel' },
  carat: { cents: 799, name: 'Carat-Oké' },
};
const TRIO_CENTS = 999;   // trois skins à 4,99 € pour 9,99 €

// Skins contenus dans un achat : « skin_croco » ou « skins_croco-ampli-facette » (null si ce n'est pas un skin)
const known = (k: string) => Object.hasOwn(SKINS, k);
export function skinsOf(id: string): string[] | null {
  if (id.startsWith('skin_')) { const k = id.slice(5); return known(k) ? [k] : null; }
  if (id.startsWith('skins_')) { const ks = id.slice(6).split('-'); return ks.length === 3 && new Set(ks).size === 3 && ks.every(k => known(k) && SKINS[k].cents === 499) ? ks : null; }
  return null;
}
export function packOf(id: string) {
  if (Object.hasOwn(PACKS, id)) return PACKS[id];
  const ks = skinsOf(id);
  if (!ks) return undefined;
  return ks.length === 1
    ? { coins: 1, cents: SKINS[ks[0]].cents, name: `Skin « ${SKINS[ks[0]].name} » — Pompelup` }
    : { coins: 1, cents: TRIO_CENTS, name: `Trio mythique (${ks.map(k => SKINS[k].name).join(', ')}) — Pompelup` };
}
// Skins de saison : du 1er décembre au 7 janvier (un jour de marge pour les fuseaux horaires)
export function onSale(id: string, now = new Date()) {
  const ks = skinsOf(id);
  if (!ks) return true;
  const m = now.getUTCMonth() + 1, d = now.getUTCDate();
  return ks.every(k => SKINS[k].season !== 'noel' || m === 12 || (m === 1 && d <= 7));
}

export const admin = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

export async function stripe(path: string, init: { method?: string; body?: URLSearchParams } = {}) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: init.method || 'GET',
    headers: { Authorization: `Bearer ${Deno.env.get('STRIPE_SECRET_KEY')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: init.body,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `Stripe ${res.status}`);
  return data;
}

// Session Checkout payée : on enregistre l'achat (idempotent, une ligne par session).
// La colonne « credited » n'est jamais touchée ici : seuls claim_coin_purchases() / claim_pass_purchases() la passent à vrai.
// deno-lint-ignore no-explicit-any
export async function markPaid(s: any) {
  if (s.payment_status !== 'paid') return false;
  const m = s.metadata || {}, pack = packOf(String(m.pack_id || ''));
  if (!m.user_id || !pack) return false;
  const { error } = await admin().from('coin_purchases').upsert({
    stripe_session_id: s.id, user_id: m.user_id, pack_id: m.pack_id, coins: pack.coins,
    amount_cents: s.amount_total ?? pack.cents, currency: s.currency || 'eur', status: 'paid', paid_at: new Date().toISOString(),
  }, { onConflict: 'stripe_session_id' });
  if (error) throw error;
  return true;
}
