import { getLookPreview, getSiteTheme } from "@/lib/theme";
import { isWorldTheme } from "@/config/site";
import KaliSky from "@/components/site/KaliSky";
import PreviewBar from "@/components/site/PreviewBar";

/**
 * Wraps a public page in its festival "world".
 *   Kali                            the animated Amavasya sky (styles/kali.css)
 *   Saraswati, Boishakh, year-round a still of the moving world, which the
 *                                   homepage brings to life (styles/worlds.css)
 *   Durga                           nothing: it renders exactly as before
 */
export default async function ThemeWorld({ children }: { children: React.ReactNode }) {
  const [theme, preview] = await Promise.all([getSiteTheme(), getLookPreview()]);
  const bar = preview && <PreviewBar look={preview} />;
  if (theme === "kali")
    return (
      <div className="kali-world">
        <KaliSky />
        {children}
        {bar}
      </div>
    );
  if (isWorldTheme(theme))
    return (
      <div className={`world w-${theme}`}>
        <div className="world-still" aria-hidden="true" />
        {children}
        {bar}
      </div>
    );
  return (
    <>
      {children}
      {bar}
    </>
  );
}
