export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
export const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const fmt = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const daysBetween = (a, b) => Math.max(1, Math.round((new Date(b) - new Date(a)) / 864e5) + 1);
// Issue day counts as day 1. Days in the first period cost first_period_rent per day; each day after costs daily_rate. Gas charge is one-time.
export function cost(g, from, to) {
  const days = daysBetween(from, to), p = Number(g.first_period_days);
  const rent = Math.min(days, p) * Number(g.first_period_rent) + Math.max(0, days - p) * Number(g.daily_rate);
  return { days, gas: Number(g.gas_charge), rent, total: Number(g.gas_charge) + rent };
}
