import { LOOKS } from "@/config/year";
import type { ThemeName } from "@/config/site";
import { stopPreviewAction } from "@/lib/look-actions";

/** Only a signed-in admin who pressed Preview ever sees this. */
export default function PreviewBar({ look }: { look: ThemeName }) {
  return (
    <form action={stopPreviewAction} className="fixed bottom-4 left-4 z-[95] flex items-center gap-3 whitespace-nowrap rounded-full py-1.5 pl-5 pr-1.5 text-sm font-semibold print:hidden" style={{ background: "#14171f", color: "#fff", boxShadow: "0 12px 32px rgba(0,0,0,.4)" }}>
      <span>Preview: {LOOKS.find((l) => l.value === look)?.name}. Visitors don’t see this.</span>
      <button className="rounded-full px-4 py-1.5" style={{ background: "#fff", color: "#14171f" }}>Stop preview</button>
    </form>
  );
}
