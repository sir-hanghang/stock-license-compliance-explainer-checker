"use client";

// Real proof beside the pricing offer: the number of checks completed in the
// last 7 days, counted from this site's own event store (task_complete rows;
// QA probe rows are excluded server-side). The real count is shown as it is —
// nothing is invented here — and the page renders nothing while the count is
// unknown or still zero: a zero count is not proof of anything.

import { useEffect, useState } from "react";

export function ResultsCount() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/_site/results", { headers: { accept: "application/json" } })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { results7d?: number } | null) => {
        if (!cancelled && data && typeof data.results7d === "number") setCount(data.results7d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (count === null || count <= 0) return null;
  return (
    <p className="results-count" data-results-count={count}>
      {count === 1 ? "1 check" : `${count} checks`} completed in the last 7 days
    </p>
  );
}
