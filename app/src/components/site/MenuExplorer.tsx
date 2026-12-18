'use client';

/**
 * "What's cooking" — the event's menu on its own page, day by day (the event's
 * Food, Admin → Website, spec/23). Daytime cards glow like afternoon, evening
 * cards like night. Every dish has its photo, Bangla name and one line on what it is.
 */
import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { dishSrc, plateFor, todayET, type Dish, type Meal } from '@/lib/pujo-menu';

const mon = (date: string) => (date ? new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }) : '');

function Mark({ plate }: { plate: Dish['plate'] }) {
  const nv = plate === 'nv';
  return <span className={`food-mark${nv ? ' nv' : ''}`} role="img" aria-label={nv ? 'Non-veg' : 'Veg'} />;
}

function Seg<T extends string>({
  label,
  group,
  value,
  options,
  onChange,
}: {
  label: string;
  group: string;
  value: T;
  options: { v: T; text: React.ReactNode }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="thali-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)}>
          {value === o.v && (
            <motion.span layoutId={`mx-${group}`} className="thali-seg__pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
          )}
          <span className="relative">{o.text}</span>
        </button>
      ))}
    </div>
  );
}

export default function MenuExplorer({ meals: all, poster }: { meals: Meal[]; poster?: string | null }) {
  const reduce = !!useReducedMotion();
  const today = todayET();
  const DAYS = [...new Set(all.map((m) => m.date))].map((date) => {
    const first = all.find((m) => m.date === date)!;
    return { key: date || 'day', label: first.day || 'The day', date, n: mon(date) };
  });
  const [day, setDay] = useState<string>(DAYS.find((d) => d.date === today)?.key ?? DAYS[0]?.key ?? 'day');
  const [veg, setVeg] = useState(false);
  const [kids, setKids] = useState(false);
  const meals = all.filter((m) => (m.date || 'day') === day);
  const hasVeg = all.some((m) => [...m.adults, ...m.kids].some((d) => d.plate !== 'both'));
  const hasKids = all.some((m) => m.kids.length > 0);

  return (
    <div className="pmx">
      <div className="pmx-bar">
        <h2>
          <span className="bn">কী রান্না হচ্ছে</span>
          What&apos;s cooking
        </h2>
        <div className="pmx-controls">
          {hasVeg && (
          <Seg
            label="Plate"
            group="plate"
            value={veg ? 'veg' : 'nv'}
            onChange={(v) => setVeg(v === 'veg')}
            options={[
              { v: 'nv', text: <><Mark plate="nv" /> Non-veg</> },
              { v: 'veg', text: <><Mark plate="veg" /> Veg</> },
            ]}
          />
          )}
          {hasKids && (
          <Seg
            label="Menu"
            group="age"
            value={kids ? 'kids' : 'adults'}
            onChange={(v) => setKids(v === 'kids')}
            options={[
              { v: 'adults', text: 'Adults' },
              { v: 'kids', text: 'Kids' },
            ]}
          />
          )}
        </div>
      </div>

      {DAYS.length > 1 && (
      <div className="pmx-days" role="tablist" aria-label="Day">
        {DAYS.map((d) => {
          const on = d.key === day;
          const ms = all.filter((m) => (m.date || 'day') === d.key).map((m) => m.meal);
          return (
            <button key={d.key} type="button" role="tab" aria-selected={on} className="pmx-day" onClick={() => setDay(d.key)}>
              {on && <motion.span layoutId="pmx-day" className="pmx-day__on" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
              <span className="relative">
                <span className="w">{d.label}</span>
                <span className="n">{d.n}</span>
                <span className="m">{ms.join(' · ')}</span>
              </span>
            </button>
          );
        })}
      </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${day}-${veg}-${kids}`}
          className="pmx-meals"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {meals.map((m, mi) => {
            const lunch = !(m.night ?? m.meal === 'Dinner');
            const list = plateFor(m, veg, kids);
            return (
              <article key={m.id} className={`pmx-meal ${lunch ? 'lunch' : 'dinner'}`}>
                <header>
                  <div>
                    <h3>
                      {m.meal}
                      {kids ? ' · Kids' : ''}
                    </h3>
                    <span className="bn">{m.bn || (lunch ? 'দুপুরের খাবার' : 'রাতের খাবার')}</span>
                  </div>
                  <span className="pmx-meal__sky" aria-hidden />
                </header>
                <ul>
                  {list.map((x, i) => (
                    <motion.li
                      key={x.slug}
                      initial={reduce ? false : { opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: reduce ? 0 : 0.08 + mi * 0.08 + i * 0.04, duration: 0.3 }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={dishSrc(x)} alt="" loading="lazy" />
                      <div>
                        <p className="nm">
                          {hasVeg && <Mark plate={x.plate} />}
                          <span>{x.name}</span>
                          {x.star && <span className="only">Special</span>}
                        </p>
                        {x.bn && <p className="bn">{x.bn}</p>}
                        {x.about && <p className="ds">{x.about}</p>}
                      </div>
                    </motion.li>
                  ))}
                </ul>

              </article>
            );
          })}
        </motion.div>
      </AnimatePresence>

      {(hasVeg || poster) && (
        <div className="pmx-note">
          {hasVeg && <span><Mark plate="veg" /> Veg</span>}
          {hasVeg && <span><Mark plate="nv" /> Non-veg</span>}
          {poster && (
            <a href={poster} target="_blank" rel="noreferrer">
              Open the menu poster
            </a>
          )}
        </div>
      )}
    </div>
  );
}
