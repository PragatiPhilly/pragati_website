import Link from 'next/link';
import {
  getActiveEvent,
  listPublishedEvents,
  getConcertPasses,
} from '@/lib/queries/events';
import { getConfig } from '@/lib/system-config';
import PujoCountdown from '@/components/site/PujoCountdown';
import Reveal from '@/components/site/Reveal';
import AlponaDivider from '@/components/site/AlponaDivider';
import AlponaSpine from '@/components/site/AlponaSpine';
import ScrollParallax from '@/components/site/ScrollParallax';
import CountUp from '@/components/site/CountUp';
import HeroParallax from '@/components/site/HeroParallax';
import SaraswatiScene from '@/components/scenes/SaraswatiScene';
import DhunuchiVignette from '@/components/scenes/DhunuchiVignette';
import DhakiVignette from '@/components/scenes/DhakiVignette';
import DoshomiVignette from '@/components/scenes/DoshomiVignette';
import KolaBou from '@/components/scenes/KolaBou';
import KalashVignette from '@/components/scenes/KalashVignette';
import RegisterPreview from '@/components/site/RegisterPreview';
import ScrollLink from '@/components/site/ScrollLink';
import Daypart from '@/components/site/Daypart';
import PetalTrail from '@/components/site/PetalTrail';
import ScrollToTop from '@/components/site/ScrollToTop';
import HomeBanner from '@/components/site/HomeBanner';
import PandalCurtain from '@/components/site/PandalCurtain';
import FloatingRegister from '@/components/site/FloatingRegister';
import LeadershipBoards from '@/components/site/LeadershipBoards';
import { getDonationMode, DONATION_COPY } from '@/lib/donation-mode';
import PhotoCarousel from '@/components/site/PhotoCarousel';
import PhotoSlideshow from '@/components/site/PhotoSlideshow';
import PosterPanels from '@/components/site/PosterPanels';
import PastLineup from '@/components/site/PastLineup';
import ThaliMenu from '@/components/site/ThaliMenu';
import { photoCredits } from '@/lib/pujo-menu';
import { eventSections } from '@/lib/home';
import { getSiteSections } from '@/lib/event-page/server';
import { headingFor, mealsForMenu } from '@/lib/event-page/model';
import { fmtTime as fmtClock } from '@/lib/pujo-schedule/model';
import { kindOf } from '@/config/year';
import {
  getCarouselImages,
  getSlideshowImages,
  getPosterImages,
  type MediaImage,
} from '@/lib/media/queries';
import { listMagazines } from '@/lib/magazines';
import MagazineShelf from '@/components/site/MagazineShelf';
import CatererSign from '@/components/site/CatererSign';
import { getCaterer } from '@/lib/caterer';
import PujoSchedule from '@/components/site/PujoSchedule';
import { venueLine } from '@/lib/pujo-schedule/server';
import { siteUrl } from '@/lib/site-url';
import { formatCents } from '@/lib/pricing';
import { site } from '@/config/site';
import { getSiteTheme } from '@/lib/theme';
import { isPujoKind } from '@/config/year';
import FestivalHome from '@/components/worlds/FestivalHome';
import PlanetHome from '@/components/worlds/PlanetHome';
import { StringLights, Kandils, DiyaRow, Rangoli } from '@/components/site/DiwaliDecor';
import EventRecap from '@/components/site/EventRecap';
import { getPostEventMode, getRecap, isPostEvent } from '@/lib/season';
import { homeBoxCard } from '@/lib/home-box';
import { getHomeBox } from '@/lib/home-box-server';

function toPhoto(m: MediaImage) {
  return {
    fileBase: m.fileBase,
    width: m.width,
    height: m.height,
    variants: m.variants,
    blurDataUrl: m.blurDataUrl,
  };
}

export const dynamic = 'force-dynamic';

const CARD_GRADIENTS = [
  'img-durga',
  'img-kali',
  'img-saraswati',
  'img-boishakhi',
  'img-summer',
];

function Eyebrow({
  bn,
  en,
  center = false,
}: {
  bn?: string;
  en: string;
  center?: boolean;
}) {
  return (
    <div
      className="section-eyebrow"
      style={center ? { justifyContent: 'center', width: '100%' } : undefined}
    >
      <span className="bar" />
      {bn ? (
        <>
          <span className="bn-tag">{bn}</span> · {en}
        </>
      ) : (
        en
      )}
      {center && <span className="bar" />}
    </div>
  );
}

/** The site's look decides the homepage: a world, or the classic festival page. */
export default async function HomePage() {
  const look = await getSiteTheme();
  if (look === 'yearround') return <PlanetHome />;
  if (look === 'saraswati' || look === 'boishakh') return <FestivalHome look={look} />;
  return <ClassicHome />;
}

async function ClassicHome() {
  const [
    active,
    events,
    membershipPrice,
    carouselImages,
    slideshowImages,
    posterImages,
    magazines,
    bannerEnabled,
    bannerText,
    bannerCta,
    bannerHref,
    bannerDeadline,
    bannerStyle,
    bannerReveal,
  ] = await Promise.all([
    getActiveEvent(),
    listPublishedEvents(),
    getConfig<number>('membership_annual_price_cents'),
    getCarouselImages(),
    getSlideshowImages(),
    getPosterImages(),
    listMagazines(),
    getConfig<string>('home_banner_enabled'),
    getConfig<string>('home_banner_text'),
    getConfig<string>('home_banner_cta_label'),
    getConfig<string>('home_banner_href'),
    getConfig<string>('home_banner_deadline'),
    getConfig<string>('home_banner_style'),
    getConfig<string>('home_banner_reveal'),
  ]);
  const showBanner = bannerEnabled === 'yes' && !!bannerText?.trim();
  const donationCopy = DONATION_COPY[await getDonationMode()];
  const carouselPhotos = carouselImages.map(toPhoto);
  const slideshowPhotos = slideshowImages.map(toPhoto);
  const posterPhotos = posterImages.map(toPhoto);
  // Concert passes drive the poster "Buy tickets" buttons (deep-link to a
  // concert-only checkout for that day). Empty → the posters stay "coming soon".
  const concertPasses = active ? await getConcertPasses(active.id) : [];
  const concertBuy = (dayKey: string) => {
    const pass = concertPasses.find(
      (c) =>
        !c.onlineClosedAt &&
        Array.isArray(c.dayKeys) &&
        (c.dayKeys as string[]).includes(dayKey),
    );
    if (!pass || !active) return null;
    const price =
      pass.priceNonmemberCents >= 0
        ? pass.priceNonmemberCents
        : pass.priceMemberCents;
    return { href: `/register?event=${active.slug}&concert=${dayKey}`, price };
  };
  const now = new Date();
  const upcoming = events.filter((e) => e.endsAt > now);
  const featured =
    active && active.status === 'published' ? active : upcoming[0];
  const others = upcoming.filter((e) => e.id !== featured?.id).slice(0, 4);
  // The most recent event that is over — shown as a small "past event" card
  // once the next event is the featured one (spec/19).
  const lastPast = events
    .filter((e) => e.endsAt <= now && e.id !== featured?.id)
    .sort((a, b) => +b.endsAt - +a.endsAt)[0];
  const nyDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  const dateRange = (e: { startsAt: Date; endsAt: Date }) =>
    nyDay(e.startsAt) === nyDay(e.endsAt) ||
    // an evening event that runs past midnight is still a one-day event
    +e.endsAt - +e.startsAt < 18 * 3600 * 1000
      ? e.startsAt.toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric' })
      : `${e.startsAt.toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' })}–${e.endsAt.toLocaleDateString('en-US', { timeZone: 'America/New_York', day: 'numeric' })}`;
  // The site's look (Settings → Website theme; auto = the active event's).
  const theme = await getSiteTheme();
  const isKali = theme === 'kali';
  // The featured event's own Schedule, Programme and Food (Admin → Website,
  // spec/23), and the switches for the sections every page has.
  const [own, on] = await Promise.all([eventSections(featured, now), getSiteSections()]);
  const kind = kindOf(featured?.theme).value;
  const caterer = own.caterer;
  // Thank-you mode (spec/16): once the featured event is over the countdown
  // becomes a recap card and every Register call-to-action steps aside.
  const postEvent = isPostEvent(await getPostEventMode(), featured, now);
  // Register only while there is something to sell: an event on the calendar
  // may have no passes yet (its page then says tickets go on sale later).
  const featuredPasses = featured ? (events.find((e) => e.id === featured.id)?.passes ?? 0) : 0;
  const registerOpen = !postEvent && featuredPasses > 0;
  const recap = postEvent && featured ? await getRecap(featured) : null;
  // Before the event: a countdown, or a past festival's numbers — picked per
  // event in Admin → Events → Edit → "Homepage box" (spec/20).
  const homeBox = featured && !recap ? await getHomeBox(featured.id) : null;
  const numbersCard = homeBox ? homeBoxCard(homeBox) : null;
  // The programme is the event's own (spec/23). Its posters are the ones ticked
  // "Event posters" in Admin → Photos; the bundled ones (/public/lineup) are
  // Durga Pujo 2026's concerts and only ever show for that event (spec/17).
  const programme = own.programme;
  const bundledPosters = featured?.slug === 'durga-pujo-2026';
  const usePosters = !!programme?.posters && (posterPhotos.length > 0 || bundledPosters);
  const showLineup = !!programme && (usePosters || (!postEvent && programme.items.length > 0) || !!programme.intro);
  const progHead = headingFor('programme', kind, programme ?? undefined);
  // A banner still pointing at /register has nothing to sell once the event is
  // over — hide it. A banner linking anywhere else (an announcement) stays.
  const bannerOn =
    showBanner &&
    !(postEvent && (bannerHref?.trim() || '/register').startsWith('/register'));
  const recapDates = featured
    ? [dateRange(featured), featured.venueName].filter(Boolean).join(' · ')
    : undefined;

  return (
    <div className="relative">
      <ScrollParallax theme={theme} />
      <AlponaSpine />
      <Daypart />
      <PetalTrail targetId="hero" />
      <ScrollToTop />
      {/* One CTA at a time: only appears when no real Register button is in view */}
      {registerOpen && (
        <FloatingRegister
          label={featured ? `Register for ${featured.name}` : 'Register'}
          note={showBanner && bannerDeadline?.trim() ? 'Early Bird ends soon' : undefined}
        />
      )}

      {/* ══════════ HERO — compact, countdown floats on the seam below ══════════ */}
      <section id="hero" className="relative overflow-hidden">
        <div className="daypart-overlay" aria-hidden />
        <div className="daypart-stars" aria-hidden />
        {/* Kali Pujo is Deepavali night: festoon lights, kandils, a row of diyas */}
        {isKali && (
          <>
            <StringLights />
            <Kandils />
            <DiyaRow />
          </>
        )}
        <div
          className="hero-wash absolute inset-0 -z-10"
          style={{
            background:
              'radial-gradient(1200px 500px at 70% -10%, var(--marigold-pale) 0%, transparent 60%), radial-gradient(800px 400px at 10% 110%, var(--accent-soft) 0%, transparent 60%)',
          }}
        />
        {/* ambient life */}
        <div className="hero-sun" aria-hidden />
        <div className="hero-cloud c1" aria-hidden />
        <div className="hero-cloud c2" aria-hidden />
        <div className="hero-cloud c3" aria-hidden />
        {[
          { top: '20%', left: '8%', d: '0s', s: 8 },
          { top: '62%', left: '12%', d: '1.2s', s: 6 },
          { top: '30%', left: '24%', d: '2.4s', s: 10 },
          { top: '72%', left: '18%', d: '3.6s', s: 8 },
          { top: '12%', left: '40%', d: '1.8s', s: 6 },
          { top: '42%', left: '6%', d: '2.8s', s: 7 },
        ].map((p, i) => (
          <span
            key={i}
            className="diya-dot"
            style={{
              top: p.top,
              left: p.left,
              animationDelay: p.d,
              width: p.s,
              height: p.s,
            }}
            aria-hidden
          />
        ))}
        {[
          { left: '10%', d: '0s', cls: '' },
          { left: '25%', d: '3s', cls: 'red' },
          { left: '45%', d: '6s', cls: 'pale' },
          { left: '65%', d: '2s', cls: '' },
          { left: '85%', d: '7s', cls: 'red' },
        ].map((p, i) => (
          <span
            key={i}
            className={`petal-drop ${p.cls}`}
            style={{ left: p.left, animationDelay: p.d }}
            aria-hidden
          />
        ))}
        {theme === 'durga' && (
          <>
            <div className="kolabou left">
              <KolaBou />
            </div>
            <div className="kolabou right">
              <KolaBou flip />
            </div>
          </>
        )}

        {bannerOn &&
          (() => {
            const banner = (
              <HomeBanner
                text={bannerText}
                ctaLabel={bannerCta?.trim() || undefined}
                href={bannerHref?.trim() || '/register'}
                deadline={bannerDeadline?.trim() || undefined}
                eyebrow={
                  postEvent
                    ? 'From Pragati'
                    : featured
                      ? `${featured.name} · registration open`
                      : undefined
                }
                style={
                  bannerStyle === 'alpona' || bannerStyle === 'toran'
                    ? bannerStyle
                    : 'aurora'
                }
              />
            );
            return (
              <div className="relative z-[3]">
                {bannerReveal === 'yes' ? (
                  <div className="mx-auto w-full max-w-6xl px-5 pt-5">
                    <PandalCurtain>
                      <div className="-mx-5 -mt-5">{banner}</div>
                    </PandalCurtain>
                  </div>
                ) : (
                  banner
                )}
              </div>
            );
          })()}

        <div className="mx-auto w-full max-w-6xl px-5 pt-5 pb-12 md:pt-6 md:pb-16 grid md:grid-cols-[1fr_1.12fr] gap-8 items-center relative z-[2]">
          <div>
            <Reveal>
              <p
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] px-4 py-2 rounded-full mb-4"
                style={{
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                <span
                  className="inline-block w-2 h-2 rounded-full animate-pulse"
                  style={{ background: 'var(--sindoor)' }}
                />
                <span className="font-[family-name:var(--font-bangla)] normal-case tracking-normal text-sm">
                  ১৯৭২ থেকে
                </span>
                · Since {site.foundedYear} · a 501(c)(3) non-profit
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <h1 className="font-[family-name:var(--font-display)] text-5xl md:text-[56px] font-black leading-[1.04] tracking-tight">
                <span
                  className="font-[family-name:var(--font-bangla)] block text-xl md:text-2xl font-normal mb-3"
                  style={{ color: 'var(--terracotta)' }}
                >
                  {isKali
                    ? 'অমাবস্যার আঁধারে, হাজার প্রদীপের আলো'
                    : 'আলো জ্বেলে যাও, ঐতিহ্যে ভাসো'}
                </span>
                {isKali ? (
                  <>
                    On the{' '}
                    <span className="kali-glow-word" style={{ color: 'var(--marigold-bright)' }}>
                      darkest
                    </span>{' '}
                    night,
                    <br />
                    we light a{' '}
                    <em className="not-italic" style={{ color: 'var(--sindoor)' }}>
                      thousand lamps
                    </em>
                    .
                  </>
                ) : (
                  <>
                    Where the <span style={{ color: 'var(--sindoor)' }}>dhaak</span>{' '}
                    beats,
                    <br />
                    and home{' '}
                    <em
                      className="not-italic"
                      style={{ color: 'var(--terracotta)' }}
                    >
                      comes alive
                    </em>
                    .
                  </>
                )}
              </h1>
            </Reveal>
            <Reveal delay={0.16}>
              <p
                className="mt-6 text-lg max-w-xl leading-relaxed"
                style={{ color: 'var(--ink-soft)' }}
              >
                {isKali ? (
                  <>
                    Maa Kali&apos;s night of diyas, devotion and togetherness —
                    Bengali Philadelphia gathered under one roof, the way Pragati
                    has done it since {site.foundedYear}.
                  </>
                ) : (
                  <>
                    Three days of light. A thousand familiar faces. Bengali
                    Philadelphia, lit up like a village courtyard at Pujo — Pragati
                    has been bringing this home since {site.foundedYear}.
                  </>
                )}
              </p>
            </Reveal>
            <Reveal delay={0.24}>
              <div className="mt-8 flex flex-col sm:flex-row sm:flex-nowrap gap-4 sm:items-center">
                {!registerOpen ? (
                  <Link
                    href="/signup"
                    className="btn-primary sm:whitespace-nowrap !px-7"
                  >
                    Become a member →
                  </Link>
                ) : (
                  <Link
                    href="/register"
                    data-register-cta
                    className="btn-primary sm:whitespace-nowrap !px-7"
                  >
                    Register for {featured ? featured.name : 'the next event'} →
                  </Link>
                )}
                {showLineup && (
                  <ScrollLink
                    to="lineup"
                    className="btn-secondary sm:whitespace-nowrap"
                  >
                    {postEvent
                      ? 'Look back at the lineup'
                      : <>See this year&apos;s lineup</>}
                  </ScrollLink>
                )}
              </div>
            </Reveal>
            {/* mobile countdown (desktop version floats between sections) */}
            {featured && recap && (
              <Reveal delay={0.34} className="md:hidden">
                <EventRecap className="mt-10 block" recap={recap} dates={recapDates} />
              </Reveal>
            )}
            {featured && !recap && numbersCard && (
              <Reveal delay={0.34} className="md:hidden">
                <EventRecap className="mt-10 block" recap={numbersCard} dates={homeBox?.foot || undefined} />
              </Reveal>
            )}
            {featured && !recap && !numbersCard && (
              <Reveal delay={0.34} className="md:hidden">
                <PujoCountdown
                  className="mt-10 inline-block"
                  name={featured.name}
                  theme={featured.theme}
                  startsAt={featured.startsAt}
                  endsAt={featured.endsAt}
                  now={now}
                />
              </Reveal>
            )}
          </div>

          <Reveal delay={0.2}>
            {theme === 'kali' ? (
              // Kali uses the pandal photo for now (Sayantan, 2026-10-19) until a
              // Kali Pujo photo is ready. To go back to the illustrated scene,
              // swap <HeroParallax /> for:
              //   <KaliScene className="vignette max-w-md mx-auto" />
              <div className="relative kali-hero-scene">
                <Rangoli />
                <HeroParallax />
                {[
                  { top: '8%', left: '6%', d: '0s' },
                  { top: '22%', left: '88%', d: '1.6s' },
                  { top: '62%', left: '2%', d: '3.1s' },
                  { top: '74%', left: '92%', d: '2.3s' },
                ].map((p, i) => (
                  <span
                    key={i}
                    className="kali-spark"
                    style={{ top: p.top, left: p.left, animationDelay: p.d }}
                    aria-hidden
                  />
                ))}
              </div>
            ) : theme === 'saraswati' ? (
              <SaraswatiScene className="vignette max-w-md mx-auto" />
            ) : (
              <HeroParallax />
            )}
            {featured && (
              <div className="text-center mt-5">
                <p
                  className="text-[11px] uppercase tracking-[0.3em] font-semibold"
                  style={{ color: 'var(--terracotta)' }}
                >
                  {postEvent ? 'Just celebrated' : 'Next celebration'}
                </p>
                <p
                  className="font-[family-name:var(--font-bangla)] text-xl mt-1"
                  style={{ color: 'var(--sindoor)' }}
                >
                  {featured.nameBengali}
                </p>
                <p className="font-[family-name:var(--font-serif)] text-2xl font-semibold leading-tight">
                  {featured.name}
                </p>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* countdown — centered on the seam between hero and lineup */}
      {featured && recap && (
        <div className="hidden md:flex justify-center relative z-20 -mt-12">
          <div style={{ boxShadow: 'var(--shadow)', borderRadius: '1.25rem' }}>
            <EventRecap recap={recap} dates={recapDates} />
          </div>
        </div>
      )}
      {featured && !recap && numbersCard && (
        <div className="hidden md:flex justify-center relative z-20 -mt-12">
          <div style={{ boxShadow: 'var(--shadow)', borderRadius: '1.25rem' }}>
            <EventRecap recap={numbersCard} dates={homeBox?.foot || undefined} />
          </div>
        </div>
      )}
      {featured && !recap && !numbersCard && (
        <div className="hidden md:flex justify-center relative z-20 -mt-12">
          <div style={{ boxShadow: 'var(--shadow)', borderRadius: '1.25rem' }}>
            <PujoCountdown
              name={featured.name}
              theme={featured.theme}
              startsAt={featured.startsAt}
              endsAt={featured.endsAt}
              now={now}
            />
          </div>
        </div>
      )}

      {/* ══════════ SCHEDULE — the terracotta temple wall (the event's own, Admin → Website) ══════════ */}
      {own.schedule && (
        <PujoSchedule
          days={own.schedule.days}
          flyer={own.flyer}
          nowISO={now.toISOString()}
          venue={venueLine(featured)}
          pageUrl={siteUrl('/#schedule')}
          eventId={own.eventId ?? undefined}
          eventName={featured?.name}
          heading={headingFor('schedule', kind, own.schedule)}
          durga={kind === 'durga'}
        />
      )}

      {/* ══════════ THIS YEAR'S LINEUP — star nights ══════════ */}
      {showLineup && (
      <section
        id="lineup"
        className="mx-auto max-w-6xl px-5 pt-16 pb-12 scroll-mt-20"
      >
        <Reveal>
          <div className={`text-center ${postEvent ? 'mb-7' : 'mb-12'}`}>
            <Eyebrow
              bn={progHead.bn}
              en={`${isKali ? 'Pujo night' : kind === 'durga' ? 'Pujo weekend' : featured?.name ?? ''} · ${postEvent ? 'thank you for coming' : 'live on stage'}`}
              center
            />
            <h2
              className={`font-[family-name:var(--font-display)] font-black leading-tight ${postEvent ? 'text-2xl md:text-3xl' : 'text-3xl md:text-5xl'}`}
            >
              {bundledPosters && usePosters && !programme?.title ? (
                <>
                  Two nights. Two{' '}
                  <em style={{ color: 'var(--sindoor)' }}>legends</em>.
                </>
              ) : (
                progHead.en
              )}
            </h2>
            {programme?.intro && (
              <p className="mt-4 mx-auto max-w-2xl leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
                {programme.intro}
              </p>
            )}
          </div>
        </Reveal>
        {!usePosters ? null : postEvent ? (
          // The concerts are over — a compact "who played" strip instead of
          // two full-height posters (spec/17).
          <Reveal>
            <PastLineup
              acts={
                posterPhotos.length > 0
                  ? posterPhotos.slice(0, 4).map((photo) => ({ photo }))
                  : [
                      {
                        src: '/lineup/anjan-dutt.jpg',
                        artist: 'Anjan Dutt & The Electric Band',
                        when: 'Sat, Oct 10 · Greater Philadelphia Expo Center',
                      },
                      {
                        src: '/lineup/bhoomi.jpg',
                        artist: 'Bhoomi',
                        when: 'Sun, Oct 11 · Greater Philadelphia Expo Center',
                      },
                    ]
              }
            />
          </Reveal>
        ) : posterPhotos.length > 0 ? (
          <>
            <PosterPanels photos={posterPhotos} />
            {concertPasses.length > 0 && active && !postEvent && (
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                {concertPasses.map((c) => {
                  const day = Array.isArray(c.dayKeys)
                    ? (c.dayKeys as string[])[0]
                    : undefined;
                  const price =
                    c.priceNonmemberCents >= 0
                      ? c.priceNonmemberCents
                      : c.priceMemberCents;
                  // Closed for online sale (Admin → Events): no buy link,
                  // but say plainly that tickets are still sold at the door.
                  if (c.onlineClosedAt)
                    return (
                      <span
                        key={c.id}
                        className="btn-secondary !py-2.5 !px-6 text-sm cursor-default"
                        aria-disabled="true"
                      >
                        🎟 {c.name} · tickets at the venue
                      </span>
                    );
                  return (
                    <Link
                      key={c.id}
                      href={`/register?event=${active.slug}&concert=${day ?? ''}`}
                      className="btn-primary !py-2.5 !px-6 text-sm"
                      title={`Buy · ${formatCents(price)}`}
                    >
                      🎟 {c.name} · {formatCents(price)}
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div className="grid md:grid-cols-2 gap-7 items-stretch">
            {[
              {
                src: '/lineup/anjan-dutt.jpg',
                alt: 'Pragati presents Anjan Dutt & The Electric Band — the only East Coast stop this year. Oct 10, 7:30 PM, Greater Philadelphia Expo Center, Durga Pujo 2026',
                date: 'Sat, Oct 10, 2026 · 7:30 PM',
                venue: 'Greater Philadelphia Expo Center',
                accent: '#e9c25d',
                bg: '#14100a',
                dayKey: 'sat',
              },
              {
                src: '/lineup/bhoomi.jpg',
                alt: 'Pragati presents Bhoomi — Music of the Soil & Soul. Oct 11, 2026, 7 PM, Greater Philadelphia Expo Center',
                date: 'Sun, Oct 11, 2026 · 7:00 PM',
                venue: 'Greater Philadelphia Expo Center',
                accent: '#9fc6e4',
                bg: '#080e1c',
                dayKey: 'sun',
              },
            ].map((p, i) => {
              const buy = concertBuy(p.dayKey);
              return (
                <Reveal key={p.src} delay={i * 0.1}>
                  <div
                    className="group rounded-[26px] overflow-hidden flex flex-col h-full hover:-translate-y-1.5 transition-transform duration-300"
                    style={{
                      background: p.bg,
                      boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
                    }}
                  >
                    <div className="relative overflow-hidden aspect-[2/3]">
                      {/* Same 2:3 frame as before. The poster is shown whole
                          (object-contain, never cropped); a blurred copy of the
                          same file fills the spare space so there is no flat
                          band. Only the backdrop zooms on hover. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.src}
                        alt=""
                        aria-hidden
                        className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-60 transition-transform duration-700 group-hover:scale-[1.16]"
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.src}
                        alt={p.alt}
                        className="absolute inset-0 w-full h-full object-contain object-center drop-shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
                      />
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        )}
        {programme && programme.items.length > 0 && !postEvent && (
          <div className={`grid gap-5 ${usePosters ? 'mt-10' : ''} sm:grid-cols-2 ${programme.items.length >= 4 ? 'lg:grid-cols-4' : programme.items.length === 3 ? 'lg:grid-cols-3' : ''}`}>
            {programme.items.map((t, i) => (
              <Reveal key={i} delay={i * 0.06}>
                <div className="festive-card p-6 h-full">
                  {t.time && (
                    <p className="text-sm font-bold" style={{ color: 'var(--sindoor)' }}>
                      {fmtClock(t.time)}
                    </p>
                  )}
                  {t.bn && (
                    <p className="font-[family-name:var(--font-bangla)] text-3xl leading-tight" style={{ color: isKali ? 'var(--marigold-bright)' : 'var(--terracotta)' }}>
                      {t.bn}
                    </p>
                  )}
                  {t.en && <p className="font-bold text-lg mt-1">{t.en}</p>}
                  {t.text && (
                    <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
                      {t.text}
                    </p>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        )}
        {programme?.perform && !postEvent && (
          <div className="mt-8 text-center">
            <Link href="/contact" className="btn-secondary !py-2.5 !px-6 text-sm">
              Ask to perform
            </Link>
          </div>
        )}
      </section>
      )}

      {/* ══════════ FOOD — the Kolapata Thali (the event's own, Admin → Website) ══════════ */}
      {featured && own.food && (
        <section
          id="menu"
          className="mx-auto max-w-6xl px-5 pt-6 pb-12 scroll-mt-20"
        >
          <Reveal>
            <div className="text-center mb-10">
              <Eyebrow
                bn={headingFor('food', kind, own.food).bn}
                en={(() => {
                  const n = own.food.meals.length, d = new Set(own.food.meals.map((m) => m.date)).size;
                  return `${n === 1 ? 'One meal' : `${n} meals`}${d > 1 ? ` · ${d} days` : ''}`;
                })()}
                center
              />
              <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-5xl font-black leading-tight">
                {headingFor('food', kind, own.food).en === 'A taste of Bengal, served' ? (
                  <>
                    A taste of <em style={{ color: 'var(--sindoor)' }}>Bengal</em>, served.
                  </>
                ) : (
                  headingFor('food', kind, own.food).en
                )}
              </h2>
              {own.food.intro && (
                <p className="mt-4 mx-auto max-w-2xl leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
                  {own.food.intro}
                </p>
              )}
            </div>
          </Reveal>
          {caterer && (
            <Reveal delay={0.1}>
              <CatererSign caterer={caterer} />
            </Reveal>
          )}
          <ThaliMenu
            meals={mealsForMenu(own.food)}
            poster={own.food.poster || null}
            label={`${featured.name}: the menu`}
            ticketsHref={registerOpen ? `/events/${featured.slug}#tickets` : null}
          />
          {own.food.meals.some((m) => m.dishes.some((d) => photoCredits[d.photo])) && (
            <details className="thali-note">
              <summary>
                Photos show what each dish looks like. The kitchen&apos;s
                plating will differ.
              </summary>
              <p>
                Food photos from Unsplash by{' '}
                {[...new Set(own.food.meals.flatMap((m) => m.dishes.map((d) => photoCredits[d.photo]?.[1])).filter(Boolean))]
                  .sort((a, b) => a!.localeCompare(b!))
                  .join(', ')}
                .
              </p>
            </details>
          )}
        </section>
      )}


      <AlponaDivider variant="lotus" />

      {/* ══════════ MISSION ══════════ */}
      {on.about && (
      <>
      <section className="mx-auto max-w-6xl px-5 py-10 grid md:grid-cols-[1fr_1.1fr] gap-14 items-center">
        <Reveal>
          {slideshowPhotos.length > 0 ? (
            <PhotoSlideshow photos={slideshowPhotos} />
          ) : (
            <div
              className="relative rounded-[28px] overflow-hidden aspect-[4/5] grid place-items-center p-8"
              style={{
                background: isKali
                  ? 'radial-gradient(circle at 50% 42%, rgba(246,201,94,0.22) 0%, transparent 55%), linear-gradient(165deg, #1b1240 0%, #2a0f22 100%)'
                  : 'linear-gradient(165deg, var(--bg-soft) 0%, var(--marigold-pale) 100%)',
                boxShadow: 'var(--shadow)',
              }}
            >
              <div className="marigold-string" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/pragati-square.png"
                alt="Pragati"
                className="w-full max-w-[240px] rounded-2xl"
                style={{ boxShadow: '0 14px 34px rgba(0,0,0,0.28)' }}
              />
              <div
                className="absolute bottom-5 left-1/2 -translate-x-1/2 text-xs font-bold tracking-wide rounded-full px-4 py-2 whitespace-nowrap"
                style={{
                  background: 'var(--card)',
                  color: 'var(--terracotta)',
                  boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
                }}
              >
                <span className="font-[family-name:var(--font-bangla)]">
                  প্রতিষ্ঠা ১৯৭২
                </span>{' '}
                · Est. {site.foundedYear}
              </div>
            </div>
          )}
        </Reveal>
        <Reveal delay={0.12}>
          <Eyebrow en="Our mission" />
          <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-[42px] font-black leading-tight">
            <span
              className="font-[family-name:var(--font-bangla)] block text-xl font-normal mb-2"
              style={{ color: 'var(--terracotta)' }}
            >
              আমাদের লক্ষ্য, আমাদের পরিবার
            </span>
            A community built on{' '}
            <em style={{ color: 'var(--sindoor)' }}>culture</em>, compassion,
            and continuity.
          </h2>
          <blockquote
            className="my-6 pl-5 py-1 border-l-[3px]"
            style={{ borderColor: 'var(--marigold)' }}
          >
            <p
              className="font-[family-name:var(--font-bangla)] text-lg"
              style={{ color: isKali ? 'var(--marigold-bright)' : 'var(--sindoor)' }}
            >
              {isKali
                ? '“যেখানে মা শ্যামার আশীর্বাদ, সেখানেই আমাদের বাড়ি।”'
                : '“যেখানে দশভুজার আশীর্বাদ, সেখানেই আমাদের বাড়ি।”'}
            </p>
            <p
              className="font-[family-name:var(--font-serif)] italic mt-1"
              style={{ color: 'var(--ink-soft)' }}
            >
              {isKali
                ? '“Where Maa Shyama’s blessing dwells, there we make our home.”'
                : "“Where Maa Durga's blessing dwells, there we make our home.”"}
            </p>
          </blockquote>
          <p className="leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
            Formed in {site.foundedYear}, Pragati is among the oldest Bengali
            organizations on the East Coast — dedicated to honouring our shared
            heritage while welcoming every neighbour, friend, and stranger into
            the warmth of a Bengali household.
          </p>
        </Reveal>
      </section>
      </>
      )}

      <AlponaDivider variant="flower" />

      {/* ══════════ REGISTER — the major section ══════════ */}
      <section className="mx-auto max-w-6xl px-5 py-12">
        <Reveal>
          <div
            className="rounded-[32px] overflow-hidden relative grid lg:grid-cols-[1.1fr_0.9fr] gap-10 p-9 md:p-14"
            style={{
              background:
                'linear-gradient(140deg, var(--sindoor) 0%, var(--sindoor-deep) 60%, #4a0510 100%)',
              boxShadow: 'var(--shadow)',
            }}
          >
            {/* floating petals inside the band */}
            <span
              className="petal-drop pale"
              style={{ left: '12%', animationDelay: '1s' }}
              aria-hidden
            />
            <span
              className="petal-drop pale"
              style={{ left: '70%', animationDelay: '5s' }}
              aria-hidden
            />
            {recap ? (
              <div className="relative z-[2] lg:col-span-2 text-center max-w-3xl mx-auto">
                <p
                  className="font-[family-name:var(--font-bangla)] text-2xl md:text-3xl mb-3"
                  style={{ color: 'var(--marigold-bright)' }}
                >
                  ধন্যবাদ, প্রগতি পরিবার 🪔
                </p>
                <h2
                  className="font-[family-name:var(--font-display)] text-3xl md:text-5xl font-black leading-tight"
                  style={{ color: 'var(--cream)' }}
                >
                  Thank you for coming home.
                </h2>
                <p
                  className="font-[family-name:var(--font-bangla)] mt-6 text-xl leading-relaxed"
                  style={{ color: 'var(--marigold-pale)' }}
                >
                  ঢাকের তালে, ভোগের গন্ধে, হাজার চেনা মুখের ভিড়ে — এবারের পুজো
                  আপনাদের জন্যই সার্থক।
                </p>
                {recap.message && (
                  <p
                    className="mt-3 text-lg leading-relaxed"
                    style={{ color: 'var(--marigold-pale)' }}
                  >
                    {recap.message}
                  </p>
                )}
                <div className="mt-9 flex flex-wrap gap-4 items-center justify-center">
                  {recap.ctaLabel && recap.ctaHref && (
                    <a
                      href={recap.ctaHref}
                      className="inline-flex items-center gap-2.5 rounded-full px-9 py-4 text-lg font-bold transition-transform hover:-translate-y-0.5"
                      style={{
                        background: 'var(--cream)',
                        color: 'var(--sindoor)',
                        boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
                      }}
                    >
                      {recap.ctaLabel} →
                    </a>
                  )}
                  <Link
                    href="/signup"
                    className={
                      recap.ctaLabel && recap.ctaHref
                        ? 'inline-flex items-center gap-2 rounded-full px-7 py-3.5 font-semibold border transition-transform hover:-translate-y-0.5'
                        : 'inline-flex items-center gap-2.5 rounded-full px-9 py-4 text-lg font-bold transition-transform hover:-translate-y-0.5'
                    }
                    style={
                      recap.ctaLabel && recap.ctaHref
                        ? { borderColor: 'var(--marigold-pale)', color: 'var(--cream)' }
                        : {
                            background: 'var(--cream)',
                            color: 'var(--sindoor)',
                            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
                          }
                    }
                  >
                    Become a member →
                  </Link>
                </div>
              </div>
            ) : (
              <>
              <div className="relative z-[2]">
                <p
                  className="font-[family-name:var(--font-bangla)] text-2xl md:text-3xl mb-3"
                  style={{ color: 'var(--marigold-bright)' }}
                >
                  এসো, মায়ের আঙিনায় 🪔
                </p>
                <h2
                  className="font-[family-name:var(--font-display)] text-3xl md:text-5xl font-black leading-tight"
                  style={{ color: 'var(--cream)' }}
                >
                  You&apos;re invited home.
                </h2>
                <p
                  className="font-[family-name:var(--font-bangla)] mt-6 text-xl leading-relaxed max-w-lg"
                  style={{ color: 'var(--marigold-pale)' }}
                >
                  ঢাকের তালে, ভোগের গন্ধে, হাজার চেনা মুখের ভিড়ে — আপনার জন্য
                  জায়গা রাখা আছে। আসছেন তো?
                </p>
                <p
                  className="mt-3 text-lg leading-relaxed max-w-lg"
                  style={{ color: 'var(--marigold-pale)' }}
                >
                  The dhaak, the bhog, a thousand familiar faces — please come and
                  join us.
                </p>
                <div className="mt-9 flex flex-wrap gap-4 items-center">
                  <Link
                    href={registerOpen || !featured ? '/register' : `/events/${featured.slug}`}
                    data-register-cta={registerOpen || undefined}
                    className="inline-flex items-center gap-2.5 rounded-full px-9 py-4 text-lg font-bold transition-transform hover:-translate-y-0.5"
                    style={{
                      background: 'var(--cream)',
                      color: 'var(--sindoor)',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
                    }}
                  >
                    {registerOpen || !featured ? 'Register →' : 'See the details →'}
                  </Link>
                </div>
              </div>

              {/* looping anonymous preview */}
              <div className="relative z-[2] hidden lg:block">
                <RegisterPreview />
              </div>
              </>
            )}
          </div>
        </Reveal>
      </section>

      <AlponaDivider variant="arrows" />

      {/* ══════════ EVENTS ══════════ */}
      {on.events && (
      <>
      <section id="events" className="mx-auto max-w-6xl px-5 py-10">
        <Reveal>
          <div className="flex items-end justify-between gap-6 flex-wrap mb-10">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-[42px] font-black leading-tight">
                <span
                  className="font-[family-name:var(--font-bangla)] block text-xl font-normal mb-1"
                  style={{ color: 'var(--terracotta)' }}
                >
                  উৎসবের রাত
                </span>
                Festivals, food, music —{' '}
                <em style={{ color: 'var(--sindoor)' }}>together</em>.
              </h2>
            </div>
            <div className="flex items-center gap-5">
              <DhunuchiVignette className="vignette w-24 hidden sm:block" />
              <Link
                href="/events"
                className="btn-primary !py-2.5 !px-6 text-sm"
              >
                Full calendar →
              </Link>
            </div>
          </div>
        </Reveal>

        <div className="grid md:grid-cols-3 gap-5 md:grid-rows-2">
          {featured && (
            <Reveal className="md:row-span-2 md:col-span-2">
              <Link
                href={`/events/${featured.slug}`}
                className="event-card h-full min-h-[420px] block"
              >
                {featured.theme === 'durga' ? (
                  <div
                    className="img"
                    style={{
                      backgroundImage: 'url(/about/pandal-patachitra.jpg)',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }}
                  />
                ) : (
                  <div
                    className={`img ${featured.theme === 'kali' ? 'img-kali' : featured.theme === 'saraswati' ? 'img-saraswati' : 'img-durga'}`}
                  />
                )}
                <div className="overlay" />
                <div className="arrow-circle">↗</div>
                <div className="relative z-[2] p-7 w-full">
                  <span className="chip">{postEvent ? '✓ Celebrated' : '★ Featured'}</span>
                  <h3
                    className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-black"
                    style={{
                      color: '#FBF6EC',
                      textShadow: '0 2px 16px rgba(0,0,0,0.6)',
                    }}
                  >
                    {featured.nameBengali && (
                      <span
                        className="font-[family-name:var(--font-bangla)] block text-xl font-normal"
                        style={{ color: 'var(--marigold-pale)' }}
                      >
                        {featured.nameBengali}
                      </span>
                    )}
                    {featured.name}
                  </h3>
                  <p
                    className="mt-2 text-sm"
                    style={{
                      color: 'rgba(251,246,236,0.92)',
                      textShadow: '0 1px 10px rgba(0,0,0,0.55)',
                    }}
                  >
                    {dateRange(featured)} · {featured.venueName}
                  </p>
                </div>
              </Link>
            </Reveal>
          )}
          {others.map((e, i) => (
            <Reveal key={e.id} delay={0.08 * (i + 1)}>
              <Link
                href={`/events/${e.slug}`}
                className="event-card h-full block"
              >
                <div
                  className={`img ${e.theme === 'kali' ? 'img-kali' : e.theme === 'saraswati' ? 'img-saraswati' : CARD_GRADIENTS[(i + 3) % CARD_GRADIENTS.length]}`}
                />
                <div className="overlay" />
                <div className="arrow-circle">↗</div>
                <div className="relative z-[2] p-5 w-full">
                  <span className="chip">
                    {isPujoKind(e.theme) ? 'Pujo' : 'Community'}
                  </span>
                  <h3
                    className="font-[family-name:var(--font-display)] text-xl font-bold"
                    style={{ color: '#FBF6EC' }}
                  >
                    {e.nameBengali && (
                      <span
                        className="font-[family-name:var(--font-bangla)] block text-sm font-normal"
                        style={{ color: 'var(--marigold-pale)' }}
                      >
                        {e.nameBengali}
                      </span>
                    )}
                    {e.name}
                  </h3>
                  <p
                    className="mt-1 text-xs"
                    style={{ color: 'rgba(251,246,236,0.8)' }}
                  >
                    {e.startsAt.toLocaleDateString('en-US', {
                      timeZone: 'America/New_York',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
          {lastPast && (
            <Reveal delay={0.08 * (others.length + 1)}>
              <Link
                href={`/events/${lastPast.slug}`}
                className="event-card h-full block"
                style={{ filter: 'saturate(0.55)' }}
              >
                <div
                  className={`img ${lastPast.theme === 'kali' ? 'img-kali' : lastPast.theme === 'saraswati' ? 'img-saraswati' : CARD_GRADIENTS[0]}`}
                />
                <div className="overlay" />
                <div className="arrow-circle">↗</div>
                <div className="relative z-[2] p-5 w-full">
                  <span className="chip">Past event · thank you</span>
                  <h3
                    className="font-[family-name:var(--font-display)] text-xl font-bold"
                    style={{ color: '#FBF6EC' }}
                  >
                    {lastPast.nameBengali && (
                      <span
                        className="font-[family-name:var(--font-bangla)] block text-sm font-normal"
                        style={{ color: 'var(--marigold-pale)' }}
                      >
                        {lastPast.nameBengali}
                      </span>
                    )}
                    {lastPast.name}
                  </h3>
                  <p className="mt-1 text-xs" style={{ color: 'rgba(251,246,236,0.8)' }}>
                    {dateRange(lastPast)} · {lastPast.venueName}
                  </p>
                </div>
              </Link>
            </Reveal>
          )}
          {/* Only what is on the calendar shows here (Admin → Calendar). */}
        </div>
      </section>
      </>
      )}

      {/* ══════════ STATS STRIP ══════════ */}
      {on.people && (
      <>
      <section className="py-16">
        <div className="mx-auto max-w-6xl px-5 text-center">
          {/* <Reveal>
            <DhakiVignette className="vignette w-28 mx-auto mb-4" />
            <Eyebrow bn="নবমী রাত · শেষ আরতি" en="Navami night" center />
            <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-black">
              <span className="font-[family-name:var(--font-bangla)] block text-xl font-normal mb-1" style={{ color: "var(--terracotta)" }}>
                প্রগতি, সংখ্যায়
              </span>
              Pragati by the numbers
            </h2>
            <div className="beat-row mt-5">
              <span /><span /><span /><span /><span />
            </div>
          </Reveal>
          {carouselPhotos.length > 0 && (
            <Reveal delay={0.1}>
              <PhotoCarousel photos={carouselPhotos} />
            </Reveal>
          )}
          <div className={`grid grid-cols-2 md:grid-cols-4 gap-5 ${carouselPhotos.length > 0 ? "mt-10" : "mt-12"}`}>
            {[
              { n: 54, label: "Years of community", bn: "৫৪ বছর" },
              { n: 80, label: "Founding families", bn: "আশি পরিবার" },
              { n: 200, label: "Active members", bn: "দুইশো সদস্য" },
              { n: 12, label: "Annual events", bn: "বারো উৎসব" },
            ].map((s, i) => (
              <Reveal key={s.label} delay={i * 0.08}>
                <div className="festive-card p-7">
                  <CountUp to={s.n} className="font-[family-name:var(--font-display)] text-5xl font-black block" />
                  <p className="text-sm mt-2" style={{ color: "var(--ink-soft)" }}>{s.label}</p>
                  <p className="font-[family-name:var(--font-bangla)] text-sm" style={{ color: "var(--terracotta)" }}>{s.bn}</p>
                </div>
              </Reveal>
            ))}
          </div> */}

          {/* Leadership — EC + Board of Trustees, flying in from either side */}
          <div className="mt-16">
            <Eyebrow bn="নেতৃত্ব" en="Our leadership" center />
            <LeadershipBoards
              boards={[
                {
                  src: '/about/committee-2026.jpg',
                  alt: 'Pragati Executive Committee 2026–2027 members',
                  title: 'Executive Committee',
                  bn: 'কার্যকরী সমিতি',
                  meta: '2026–2027',
                },
                {
                  src: '/about/trustees.jpg',
                  alt: 'Pragati Board of Trustees members',
                  title: 'Board of Trustees',
                  bn: 'অছি পরিষদ',
                },
              ]}
            />
          </div>
        </div>
      </section>
      </>
      )}

      {/* ══════════ MAGAZINE ══════════ */}
      {on.magazine && (
      <>
      <section className="mx-auto max-w-6xl px-5 py-20 grid md:grid-cols-[auto_1fr] gap-16 items-center">
        <Reveal>
          <MagazineShelf
            magazines={magazines.map((m) => ({
              year: m.year,
              title: m.title,
              // private-store covers stream through our own route
              coverUrl: m.coverUrl
                ? m.coverUrl.startsWith('blob:')
                  ? `/api/magazines/${m.year}/cover`
                  : m.coverUrl
                : null,
            }))}
          />
        </Reveal>
        <Reveal delay={0.12}>
          <Eyebrow bn="পত্রিকা" en="Yearly publication" />
          <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-[42px] font-black leading-tight">
            <span
              className="font-[family-name:var(--font-bangla)] block text-xl font-normal mb-1"
              style={{ color: 'var(--terracotta)' }}
            >
              প্রগতি পত্রিকা
            </span>
            Voices of our community, in{' '}
            <em style={{ color: 'var(--sindoor)' }}>print</em>.
          </h2>
          <p
            className="mt-5 leading-relaxed max-w-xl"
            style={{ color: 'var(--ink-soft)' }}
          >
            Every year, Pragati publishes a curated magazine of essays, poetry,
            recipes, art, and reflections from our members — preserving Bengali
            voices across generations and oceans.{' '}
            {magazines.length > 0
              ? 'Tap a cover to browse the archive and download any year.'
              : 'Download the latest issue today.'}
          </p>
        </Reveal>
      </section>
      </>
      )}

      {/* ══════════ SHLOKA BREAKER ══════════ */}
      {on.verse && (
      <>
      <Reveal>
        <div className="shloka">
          <p className="bn-quote">&ldquo;আসছে বছর আবার হবে&rdquo;</p>
          <p className="translit">
            Aschhe bochhor abar hobe — next year, again, we will meet
          </p>
          <div className="ornament">
            <div className="line" />✦<div className="line" />
          </div>
        </div>
      </Reveal>
      </>
      )}

      {/* ══════════ MEMBERSHIP ══════════ */}
      {on.membership && (
      <>
      <section className="relative overflow-hidden py-16">
        {['5%', '20%', '35%', '55%', '70%', '85%'].map((left, i) => (
          <span
            key={left}
            className="speck"
            style={{ left, animationDelay: `${i * 1.1}s` }}
            aria-hidden
          />
        ))}
        <div className="mx-auto max-w-6xl px-5 grid md:grid-cols-[1.1fr_0.9fr] gap-14 items-center relative z-[2]">
          <Reveal>
            {isKali ? (
              <KalashVignette className="vignette w-32 mb-5" />
            ) : (
              <DoshomiVignette className="vignette w-40 mb-5" />
            )}

            <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-[44px] font-black leading-tight">
              <span
                className="font-[family-name:var(--font-bangla)] block text-xl font-normal mb-2"
                style={{ color: 'var(--terracotta)' }}
              >
                প্রগতি পরিবারের অংশ হোন
              </span>
              Become part of <em style={{ color: 'var(--sindoor)' }}>home</em> —
              away from home.
            </h2>
            <p
              className="mt-5 text-lg leading-relaxed max-w-lg"
              style={{ color: 'var(--ink-soft)' }}
            >
              Pragati&apos;s annual membership unlocks member pricing on every
              event, our yearly magazine, the annual picnic, eligibility for
              Executive Committee positions, and a real sense of belonging.
            </p>
          </Reveal>
          <Reveal delay={0.12}>
            <div
              className="festive-card relative p-8"
              style={{ boxShadow: 'var(--shadow)' }}
            >
              <p
                className="font-[family-name:var(--font-display)] text-6xl font-black"
                style={{ color: 'var(--sindoor)' }}
              >
                {formatCents(membershipPrice)}
              </p>
              <p className="text-sm mt-1" style={{ color: 'var(--ink-soft)' }}>
                <span className="font-[family-name:var(--font-bangla)]">
                  প্রতি পরিবার, প্রতি বছর
                </span>{' '}
                · per family · per year
              </p>
              <ul className="mt-6 grid gap-2.5 text-sm">
                {[
                  'Member pricing on every event during registration',
                  'Free annual Pragati magazine',
                  'Seasonal social event participation',
                  'Eligibility for Executive Committee positions',
                  'Recognition on our website & magazine',
                ].map((b) => (
                  <li key={b} className="flex gap-3 items-start">
                    <span
                      className="font-bold"
                      style={{ color: 'var(--leaf-deep)' }}
                    >
                      ✓
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className="btn-primary w-full mt-7 justify-center"
              >
                Become a member →
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
      </>
      )}

      {/* ══════════ DONATE ══════════ */}
      {on.donate && (
      <>
      <section className="mx-auto max-w-6xl px-5 py-16">
        <Reveal>
          <div
            className="rounded-3xl p-10 md:p-14 text-center relative overflow-hidden"
            style={{
              background:
                'linear-gradient(135deg, var(--terracotta-fill) 0%, var(--sindoor) 100%)',
              boxShadow: 'var(--shadow)',
            }}
          >
            <p
              className="font-[family-name:var(--font-bangla)] text-2xl mb-3 opacity-90"
              style={{ color: 'var(--cream)' }}
            >
              আপনার আশীর্বাদে
            </p>
            <h2
              className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-bold"
              style={{ color: 'var(--cream)' }}
            >
              {donationCopy.homeTitle}
            </h2>
            <p
              className="mt-3 max-w-xl mx-auto"
              style={{ color: 'var(--marigold-pale)' }}
            >
              {donationCopy.homeIntro}
            </p>
            <Link
              href="/donate"
              className="inline-block mt-7 rounded-full px-8 py-3 font-semibold transition-transform hover:-translate-y-0.5"
              style={{ background: 'var(--cream)', color: 'var(--sindoor)' }}
            >
              {donationCopy.homeCta}
            </Link>
          </div>
        </Reveal>
      </section>
      </>
      )}
    </div>
  );
}
