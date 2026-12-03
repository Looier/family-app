import * as S from '../store';
import { esc, fmt, todayStr, addDays, shortDay } from '../util';
import { allOn, evRow } from './calendar';
import { mealFor, mealLabel } from './meals';
import { todoRow, type Todo } from './todos';
import { shopSummary } from './shopping';
import { kids, ownerMini, isAssignedTo } from './members';
import { getDay } from './weekly';
import type { HealthEntry } from '../types';
import { isPainOn, wakeLabel } from '../types';
import { MOOD_FACE, icon, avatar } from '../icons';
import type { Module } from './types';

function flagged(e: HealthEntry) {
  return !!(e.fever || (e.temp != null && e.temp >= 38) || (e.pain ?? 0) > 3 || isPainOn(e) || e.tired || e.tummy || e.nauseous || e.cough || e.rash || e.emotional || e.appetite === 'poor' || e.appetite === 'none' || (e.wake && e.wake !== 'fine' && e.wake !== 'early-play'));
}
function kidLine(entries: HealthEntry[]) {
  const t = todayStr(); const list = kids();
  if (!list.length) return '';
  return `<div class="kidlines">${list.map(k => {
    const es = entries.filter(e => e.child === k.name && e.date === t).sort((a, b) => b.ts - a.ts);
    const e = es[0];
    const flag = e && flagged(e);
    let detail = 'Not logged yet';
    if (e && !flag) detail = `${e.mood != null ? MOOD_FACE[e.mood - 1] + ' ' : ''}${e.wake && e.wake !== 'fine' ? wakeLabel(e.wake) : 'All good'}`;
    else if (e) {
      const bits: string[] = [];
      if (e.wake) bits.push(wakeLabel(e.wake) || e.wake);
      if (e.fever || (e.temp != null && e.temp >= 38)) bits.push(`Fever${e.temp != null ? ' ' + e.temp + '°C' : ''}`);
      else if (e.temp != null) bits.push(e.temp + '°C');
      if (isPainOn(e)) bits.push('Pain' + (e.pain != null && e.pain > 0 ? ' ' + e.pain : '') + (e.painLocs?.length || e.painDetail ? ' (' + [...(e.painLocs || []), e.painDetail].filter(Boolean).join(', ') + ')' : ''));
      if (e.tired) bits.push('Fatigue');
      if (e.tummy) bits.push('Tummy');
      if (e.cough) bits.push('Cough');
      if (e.nauseous) bits.push('Nausea');
      if (e.rash) bits.push('Rash');
      if (e.emotional) bits.push('Emotional');
      if (e.appetite === 'poor' || e.appetite === 'none') bits.push('Low appetite');
      detail = bits.slice(0, 3).join(' · ');
    }
    return `<button class="kidline ${e ? (flag ? 'flag' : 'ok') : 'need'}" data-go2="health|entry" data-healthwho="${esc(k.name)}">${avatar(k.name, 'sm')}<b>${esc(k.name)}</b><span>${detail}</span>${e ? '' : '<em>Log</em>'}</button>`;
  }).join('')}</div>`;
}

function myOpenTodos(): Todo[] {
  if (!S.bus.me) return [];
  return S.list<Todo>('todos').filter(t => !t.done && isAssignedTo(t.who, S.bus.me))
    .sort((a, b) => (a.due || 'zzzz').localeCompare(b.due || 'zzzz') || a.title.localeCompare(b.title));
}

export function homeView(entries: HealthEntry[]) {
  const t = todayStr();
  const ev = allOn(t).filter(e => !e.id.startsWith('plan:drop:') && !e.id.startsWith('plan:pick:'));
  const evShow = ev.slice(0, 4);
  const sup = mealFor(t);
  const hasSupper = !!(sup && (sup.text || sup.recipeId));
  const cook = sup?.cook && sup.cook !== 'Unassigned' ? `<span class="cook">${ownerMini(sup.cook)} cooking</span>` : '';
  const day = getDay(t);
  const drop = day?.dropOff && day.dropOff !== 'Unassigned' ? day.dropOff : '';
  const pick = day?.pickUp && day.pickUp !== 'Unassigned' ? day.pickUp : '';
  const todayBits: string[] = [];
  if (hasSupper || (sup?.cook && sup.cook !== 'Unassigned')) {
    todayBits.push(`<div class="dash-line">${icon('utensils')}<div><span class="dash-kicker">Supper</span><b>${hasSupper ? esc(mealLabel(sup)) : 'Not planned yet'}</b>${cook}</div></div>`);
  }
  if (drop || pick) {
    todayBits.push(`<div class="dash-line">${icon('user')}<div><span class="dash-kicker">School run</span><b>${[drop ? 'Drop-off: ' + drop : '', pick ? 'Pick-up: ' + pick : ''].filter(Boolean).join(' · ')}</b></div></div>`);
  }
  const todayBody = todayBits.join('') + evShow.map(evRow).join('') + (ev.length > evShow.length ? `<button class="link seeall" data-go2="calendar|month">See all (${ev.length - evShow.length} more)</button>` : '');
  const todayCard = todayBody
    ? `<div class="card tcard t-today quiet"><h3 data-go2="plan|week" class="tap">${icon('plan')} Today ${icon('chev', 'go')}</h3>${todayBody}</div>`
    : '';

  const kidsHtml = kidLine(entries);
  const kidsCard = kidsHtml
    ? `<div class="card tcard t-health quiet"><h3 data-go2="health|entry" class="tap">${icon('health')} Kids today ${icon('chev', 'go')}</h3>${kidsHtml}</div>`
    : '';

  const mine = myOpenTodos();
  const mineShow = mine.slice(0, 3);
  const todosCard = mine.length
    ? `<div class="card tcard t-todos quiet"><h3 data-go2="todos|mine" class="tap">${icon('todos')} My to-dos <span class="todocount">${mine.length}</span>${icon('chev', 'go')}</h3>${mineShow.map(todoRow).join('')}${mine.length > mineShow.length ? `<button class="link seeall" data-go2="todos|mine">See all (${mine.length - mineShow.length} more)</button>` : ''}</div>`
    : '';

  const shop = shopSummary();
  const total = shop.reduce((n, s) => n + s.n, 0);
  const top = shop.slice(0, 4);
  const shopCard = total
    ? `<div class="card tcard t-shopping quiet"><h3 data-go2="shopping|" class="tap">${icon('shopping')} Shopping <span class="todocount">${total}</span>${icon('chev', 'go')}</h3>
      <div class="shopcounts">${top.map(s => `<span class="scpill" style="--sc:${s.color}"><span class="cemoji">${s.icon}</span> ${esc(s.name.split(' / ')[0])} <b>${s.n}</b></span>`).join('')}</div></div>`
    : '';

  const upcoming: string[] = [];
  for (let i = 1; i <= 3; i++) {
    const d = addDays(t, i);
    const es = allOn(d);
    if (!es.length) continue;
    const label = i === 1 ? 'Tomorrow' : shortDay(d);
    upcoming.push(`<h3 class="rcat">${esc(label)}</h3>${es.slice(0, 3).map(evRow).join('')}${es.length > 3 ? `<p class="muted small">${es.length - 3} more</p>` : ''}`);
  }
  const upCard = upcoming.length
    ? `<div class="card tcard t-upcoming quiet"><h3 data-go2="calendar|agenda" class="tap">${icon('calendar')} Coming up ${icon('chev', 'go')}</h3>${upcoming.join('')}</div>`
    : '';

  const cards = [todayCard, kidsCard, todosCard, shopCard, upCard].filter(Boolean);
  const h = new Date().getHours(); const hi = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return `<header class="hero-h">${S.bus.me ? avatar(S.bus.me, 'lg') : '<span class="av lg av-Family">★</span>'}<div><small>${fmt(t, { weekday: 'long', day: 'numeric', month: 'long' })}</small><h1>${hi}${S.bus.me ? ', ' + esc(S.bus.me) : ''}</h1></div></header>
  <div class="dash">${cards.join('') || '<p class="allclear">All clear for today</p>'}</div>`;
}
export const home: Module = { tabs: () => [], tab: () => '', setTab: () => {}, render: () => '', click: () => false };
