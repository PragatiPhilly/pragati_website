"use client";

/** Days, hours and minutes to a moment. Rendered on the server too, so it never flashes. */
import { useEffect, useState } from "react";

const split = (ms: number) => {
  const m = Math.max(0, Math.floor(ms / 60000));
  return { days: Math.floor(m / 1440), hours: Math.floor((m % 1440) / 60), minutes: m % 60 };
};

export default function Until({ at, now }: { at: string; now: string }) {
  const [left, setLeft] = useState(() => split(+new Date(at) - +new Date(now)));
  useEffect(() => {
    const put = () => setLeft(split(+new Date(at) - Date.now()));
    put();
    const t = setInterval(put, 15_000);
    return () => clearInterval(t);
  }, [at]);
  return (
    <div className="wd-until" role="timer" data-until={at}>
      {(["days", "hours", "minutes"] as const).map((k) => (
        <div key={k}>
          <b data-u={k}>{left[k]}</b>
          <small>{left[k] === 1 ? k.slice(0, -1) : k}</small>
        </div>
      ))}
    </div>
  );
}
