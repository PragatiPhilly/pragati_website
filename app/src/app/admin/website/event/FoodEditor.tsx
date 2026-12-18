"use client";

/**
 * An event's Food (spec/23): each meal, its dishes, veg or non-veg, what the
 * children get, with a picture from the dish library. Durga Pujo shows it as
 * the thali; the other looks as bowls. Nothing shows until switched on.
 */
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/admin/Icon";
import { DISH_LIBRARY, dishImage, guessPhoto, type Food, type FoodDish, type FoodMeal, type Plate } from "@/lib/event-page/model";
import { saveFoodAction } from "./actions";
import { SaveBar } from "./ProgrammeEditor";

export type FoodStart = { label: string; meals: FoodMeal[] };
const MEAL_NAMES: [string, string][] = [["Lunch", "দুপুরের খাবার"], ["Dinner", "রাতের খাবার"], ["Bhog", "ভোগ"], ["Breakfast", "জলখাবার"], ["Snacks", "টিফিন"]];
const PLATES: { v: Plate; label: string }[] = [
  { v: "both", label: "Everyone" },
  { v: "veg", label: "Veg plate only" },
  { v: "nv", label: "Non-veg plate only" },
];
const blankDish = (): FoodDish => ({ name: "", bn: "", photo: "", plate: "both", kids: false, star: false, about: "" });
const dayName = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "short", day: "numeric" });
let seq = 0;

export default function FoodEditor({ eventId, eventName, initial, heading, starts, dates, caterer }: { eventId: string; eventName: string; initial: Food; heading: { bn: string; en: string }; starts: FoodStart[]; dates: string[]; caterer: string | null }) {
  const router = useRouter();
  const [form, setForm] = useState<Food>(initial);
  const [base, setBase] = useState(() => JSON.stringify(initial));
  const [open, setOpen] = useState<number>(initial.meals.length ? 0 : -1);
  const [errors, setErrors] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const dirty = useMemo(() => JSON.stringify(form) !== base, [form, base]);
  const set = (p: Partial<Food>) => {
    setMsg("");
    setForm((f) => ({ ...f, ...p }));
  };
  const setMeal = (i: number, p: Partial<FoodMeal>) => set({ meals: form.meals.map((m, j) => (j === i ? { ...m, ...p } : m)) });
  const setDish = (i: number, k: number, p: Partial<FoodDish>) => setMeal(i, { dishes: form.meals[i].dishes.map((d, j) => (j === k ? { ...d, ...p } : d)) });
  const addMeal = () => {
    const last = form.meals[form.meals.length - 1];
    const meal: FoodMeal = { id: `meal-${Date.now().toString(36)}${++seq}`, date: last?.date || dates[0] || "", label: "Lunch", bn: "দুপুরের খাবার", time: "", dishes: [blankDish()] };
    set({ meals: [...form.meals, meal] });
    setOpen(form.meals.length);
  };
  const copyMeal = (i: number) => {
    const m = form.meals[i];
    set({ meals: [...form.meals.slice(0, i + 1), { ...m, id: `meal-${Date.now().toString(36)}${++seq}`, dishes: m.dishes.map((d) => ({ ...d })) }, ...form.meals.slice(i + 1)] });
    setOpen(i + 1);
  };
  const save = () =>
    start(async () => {
      setErrors([]);
      const r = await saveFoodAction(eventId, { ...form, meals: form.meals.map((m) => ({ ...m, dishes: m.dishes.filter((d) => d.name.trim() || d.bn.trim() || d.about.trim()) })) });
      if (!r.ok) return setErrors(r.errors);
      setBase(JSON.stringify(form));
      setMsg(r.message);
      router.refresh();
    });

  return (
    <div className="a-stack">
      <div className="a-ev-grid">
        <section className="a-card" aria-labelledby="fd-meals">
          <div className="a-card-h">
            <h2 className="a-h3" id="fd-meals">Meals</h2>
            <span className="a-sm">{form.meals.length ? `${form.meals.length} ${form.meals.length === 1 ? "meal" : "meals"}, shown in time order` : "Empty"}</span>
          </div>
          <div className="a-pad a-stack" style={{ gap: 12 }}>
            {form.meals.length === 0 && (
              <div className="a-empty">
                <p style={{ margin: 0 }}>
                  <b>No meals yet.</b> Add each meal with its dishes. Or start from:
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                  {starts.map((s) => (
                    <button key={s.label} type="button" className="a-btn sm" onClick={() => { set({ meals: s.meals.map((m) => ({ ...m, dishes: m.dishes.map((d) => ({ ...d })) })) }); setOpen(0); }}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {form.meals.map((m, i) => {
              const isOpen = open === i;
              const named = m.dishes.filter((d) => d.name.trim());
              return (
                <div key={m.id} className={`a-rowcard${isOpen ? " is-open" : ""}`}>
                  <div className="a-rowcard-h">
                    <button type="button" className="a-rowcard-t" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? -1 : i)}>
                      <Icon name="bowl" size={18} />
                      <b>{[m.date ? dayName(m.date) : "", m.label].filter(Boolean).join(", ") || `Meal ${i + 1}`}</b>
                      <span className="a-sm">{named.length} {named.length === 1 ? "dish" : "dishes"}{m.time ? `, ${m.time}` : ""}</span>
                    </button>
                    <button type="button" className="a-iconbtn" aria-label={`Copy meal ${i + 1}`} title="Copy this meal" onClick={() => copyMeal(i)}><Icon name="copy" size={16} /></button>
                    <button type="button" className="a-iconbtn" aria-label={`Remove meal ${i + 1}`} onClick={() => { if (!named.length || window.confirm(`Remove ${m.label} and its ${named.length} dishes?`)) { set({ meals: form.meals.filter((_, j) => j !== i) }); setOpen(-1); } }}><Icon name="trash" size={16} /></button>
                  </div>
                  {isOpen && (
                    <div className="a-stack" style={{ gap: 12, marginTop: 12 }}>
                      <div className="a-row2" style={{ gap: 12 }}>
                        <div className="a-field">
                          <label htmlFor={`fd-d-${i}`}>Day</label>
                          <select id={`fd-d-${i}`} className="a-in" value={m.date} onChange={(e) => setMeal(i, { date: e.target.value })}>
                            {!dates.includes(m.date) && <option value={m.date}>{m.date ? dayName(m.date) : "Pick a day"}</option>}
                            {dates.map((d) => <option key={d} value={d}>{dayName(d)}</option>)}
                          </select>
                        </div>
                        <div className="a-field">
                          <label htmlFor={`fd-l-${i}`}>Meal</label>
                          <input id={`fd-l-${i}`} className="a-in" list="fd-meal-names" value={m.label} maxLength={30} onChange={(e) => {
                            const bn = MEAL_NAMES.find(([en]) => en.toLowerCase() === e.target.value.trim().toLowerCase())?.[1];
                            setMeal(i, { label: e.target.value, ...(bn && (!m.bn || MEAL_NAMES.some(([, b]) => b === m.bn)) ? { bn } : {}) });
                          }} />
                        </div>
                        <div className="a-field" style={{ flex: "0 1 140px" }}>
                          <label htmlFor={`fd-t-${i}`}>Time <span className="a-sm">(optional)</span></label>
                          <input id={`fd-t-${i}`} className="a-in a-num" type="time" value={m.time} onChange={(e) => setMeal(i, { time: e.target.value })} />
                        </div>
                      </div>
                      <div className="a-field">
                        <label htmlFor={`fd-b-${i}`}>Meal in Bengali <span className="a-sm">(optional)</span></label>
                        <input id={`fd-b-${i}`} className="a-in bn" lang="bn" value={m.bn} maxLength={60} placeholder="দুপুরের খাবার" onChange={(e) => setMeal(i, { bn: e.target.value })} />
                      </div>
                      <p className="a-lbl" style={{ margin: "4px 0 0", fontWeight: 650 }}>Dishes</p>
                      {m.dishes.map((d, k) => (
                        <div key={k} className="a-dish">
                          <label className="a-dish-pic" title="Picture from the dish library">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={dishImage(d.photo)} alt="" />
                            <select aria-label={`Picture for ${d.name || `dish ${k + 1}`}`} value={d.photo} onChange={(e) => setDish(i, k, { photo: e.target.value })}>
                              <option value="">No picture (a leaf plate)</option>
                              {DISH_LIBRARY.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}
                            </select>
                          </label>
                          <div className="a-dish-f">
                            <div className="a-row2" style={{ gap: 10 }}>
                              <input className="a-in" aria-label="Dish" value={d.name} maxLength={60} placeholder="Dish, like Khichuri" onChange={(e) => setDish(i, k, { name: e.target.value })} onBlur={() => { if (!d.photo && d.name.trim()) { const g = guessPhoto(d.name); if (g) setDish(i, k, { photo: g }); } }} />
                              <input className="a-in bn" lang="bn" aria-label="Dish in Bengali" value={d.bn} maxLength={60} placeholder="খিচুড়ি" onChange={(e) => setDish(i, k, { bn: e.target.value })} />
                            </div>
                            <div className="a-dish-opts">
                              <select className="a-in" aria-label="Who gets it" value={d.plate} onChange={(e) => setDish(i, k, { plate: e.target.value as Plate })} style={{ width: "auto", minHeight: 38 }}>
                                {PLATES.map((p) => <option key={p.v} value={p.v}>{p.label}</option>)}
                              </select>
                              <label className="a-check sm"><input type="checkbox" checked={d.kids} onChange={(e) => setDish(i, k, { kids: e.target.checked })} />Children’s menu</label>
                              <label className="a-check sm"><input type="checkbox" checked={d.star} onChange={(e) => setDish(i, k, { star: e.target.checked })} />The main dish</label>
                              <span style={{ flex: 1 }} />
                              <button type="button" className="a-iconbtn" aria-label={`Remove ${d.name || `dish ${k + 1}`}`} onClick={() => setMeal(i, { dishes: m.dishes.filter((_, j) => j !== k) })}><Icon name="trash" size={16} /></button>
                            </div>
                            <input className="a-in" aria-label="One line about it" value={d.about} maxLength={160} placeholder="One line about it (optional), shown when someone taps the dish" onChange={(e) => setDish(i, k, { about: e.target.value })} style={{ minHeight: 38 }} />
                          </div>
                        </div>
                      ))}
                      <button type="button" className="a-btn sm" style={{ alignSelf: "flex-start" }} onClick={() => setMeal(i, { dishes: [...m.dishes, blankDish()] })} disabled={m.dishes.length >= 24}>
                        <Icon name="plus" size={16} />Add a dish
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            <datalist id="fd-meal-names">{MEAL_NAMES.map(([en]) => <option key={en} value={en} />)}</datalist>
            <button type="button" className="a-btn" style={{ alignSelf: "flex-start" }} onClick={addMeal} disabled={form.meals.length >= 12}>
              <Icon name="plus" size={18} />Add a meal
            </button>
            <p className="a-sm" style={{ margin: 0 }}>
              “Veg plate only” and “Non-veg plate only” let visitors switch between the two plates. Dishes for everyone are on both.
            </p>
          </div>
        </section>

        <section className="a-card" aria-labelledby="fd-home">
          <div className="a-card-h"><h2 className="a-h3" id="fd-home">On the homepage</h2></div>
          <div>
            <div className="a-set">
              <span className="a-what"><b>Show the food</b><span>On the homepage while {eventName} is current or next, until it is over, and on its own page</span></span>
              <button type="button" role="switch" className="a-sw" aria-checked={form.on} aria-label="Show the food" onClick={() => set({ on: !form.on })} />
            </div>
            <div className="a-set">
              <span className="a-what"><b>The caterer’s sign</b><span>{caterer ? `${caterer}, with the logo from Photos` : "The caterer is switched off in Website → Menu and caterer"}</span></span>
              <button type="button" role="switch" className="a-sw" aria-checked={form.caterer} aria-label="Show the caterer" onClick={() => set({ caterer: !form.caterer })} />
            </div>
          </div>
          <div className="a-pad a-stack" style={{ gap: 12 }}>
            <div className="a-field">
              <label htmlFor="fd-title">Heading</label>
              <input id="fd-title" className="a-in" value={form.title} maxLength={80} placeholder={heading.en} onChange={(e) => set({ title: e.target.value })} />
            </div>
            <div className="a-field">
              <label htmlFor="fd-titlebn">Heading in Bengali</label>
              <input id="fd-titlebn" className="a-in bn" lang="bn" value={form.titleBn} maxLength={80} placeholder={heading.bn} onChange={(e) => set({ titleBn: e.target.value })} />
            </div>
            <div className="a-field">
              <label htmlFor="fd-intro">A line under the heading <span className="a-sm">(optional)</span></label>
              <textarea id="fd-intro" className="a-in a-ta" rows={3} maxLength={400} value={form.intro} placeholder="Khichuri, labra, something fried and something sweet." onChange={(e) => set({ intro: e.target.value })} />
            </div>
            <div className="a-field">
              <label htmlFor="fd-poster">Menu poster <span className="a-sm">(optional)</span></label>
              <input id="fd-poster" className="a-in" value={form.poster} maxLength={400} placeholder="A link to the poster picture" onChange={(e) => set({ poster: e.target.value })} />
            </div>
            <p className="a-sm" style={{ margin: 0 }}>Empty headings use the look’s own words, shown faintly in the boxes.</p>
          </div>
        </section>
      </div>
      <SaveBar dirty={dirty} pending={pending} errors={errors} msg={msg} onSave={save} onUndo={() => { setForm(JSON.parse(base)); setErrors([]); }} />
    </div>
  );
}
