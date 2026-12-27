"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { IconDeviceTv, IconLock, IconMovie } from "@tabler/icons-react";
import { ITEM_MAP, TIERS } from "@/lib/marvel-watchlist-data";
import { FRANCHISES, type Franchise } from "@/lib/marvel-franchises";

const ICON_STYLE = { width: "1em", height: "1em" } as const;

type MediaType = "movie" | "tv";
// What the Filmy / Seriale / Serie filmowe switch shows.
type View = MediaType | "franchise";
type Mode = "ranking" | "disagree";

// How many people's ratings an item needs to be ranked: movies need 2, so one person's
// placement can't decide a movie's spot alone; series are watched less, so one is enough.
// Items below the minimum still show, greyed out, in a "waiting" section under the ranking.
const MIN_VOTES: Record<MediaType, number> = { movie: 2, tv: 1 };
// How many items at each end of the ranking get the best/worst highlight.
const HIGHLIGHT = 3;
// A movie series is ranked once at least this many of its movies are ranked themselves.
const FRANCHISE_MIN_RATED = 3;
const MEDALS = ["🥇", "🥈", "🥉"];

interface Vote {
  userId: string;
  name: string;
  mine: boolean;
  tier: string;
  score: number;
}

interface ItemStat {
  itemId: string;
  average: number;
  votes: Vote[];
}

// The ranking as of the last 2-week update; the live ranking's +/- arrows compare against it.
interface Snapshot {
  takenAt: string;
  nextAt: string;
  items: ItemStat[];
}

interface Props {
  watched: Set<string>;
  posters: Record<string, string>;
}

const TIER_LABEL: Record<string, string> = Object.fromEntries(TIERS.map((t) => [t.key, t.label]));

// One decimal is plenty; drop a trailing ".0" so whole scores read as "11" or "9".
const formatScore = (n: number) => String(Math.round(n * 10) / 10);

// Polish plural: 1 ocena, 2–4 oceny (but 12–14 ocen), otherwise ocen.
const ratingsWord = (n: number) =>
  n === 1 ? "ocena" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "oceny" : "ocen";

const bestCount = (s: ItemStat) => s.votes.filter((v) => v.tier === "best").length;
const title = (s: ItemStat) => ITEM_MAP[s.itemId].title;
// Gap between the highest and lowest score anyone gave — the "Różnice" mode sorts by this.
const spread = (s: ItemStat) => Math.max(...s.votes.map((v) => v.score)) - Math.min(...s.votes.map((v) => v.score));

// Drops the votes of excluded people and recomputes each average from whoever is left.
// Each remaining vote keeps its score — it depends only on that person's own board.
function withoutExcluded(stats: ItemStat[], excluded: Set<string>): ItemStat[] {
  if (excluded.size === 0) return stats;
  return stats.flatMap((s) => {
    const votes = s.votes.filter((v) => !excluded.has(v.userId));
    if (votes.length === 0) return [];
    return [{ ...s, votes, average: votes.reduce((sum, v) => sum + v.score, 0) / votes.length }];
  });
}

// minVotes is capped at the number of people still included, so with one person selected
// the ranking shows just their own list instead of nothing.
function buildLists(stats: ItemStat[], mediaType: MediaType, includedCount: number) {
  const ofType = stats.filter((s) => ITEM_MAP[s.itemId]?.mediaType === mediaType);
  const min = Math.min(MIN_VOTES[mediaType], Math.max(includedCount, 1));
  // Ties: more ratings first (a more trusted average), then more BEST picks, then title.
  const ranked = ofType
    .filter((s) => s.votes.length >= min)
    .sort((a, b) => b.average - a.average || b.votes.length - a.votes.length || bestCount(b) - bestCount(a) || title(a).localeCompare(title(b)));
  const waiting = ofType.filter((s) => s.votes.length < min).sort((a, b) => b.average - a.average || title(a).localeCompare(title(b)));
  // Disagreement needs at least two opinions; ties go to the higher-rated item.
  const disagree = ofType
    .filter((s) => s.votes.length >= 2)
    .sort((a, b) => spread(b) - spread(a) || b.average - a.average || title(a).localeCompare(title(b)));
  return { ranked, waiting, disagree };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const formatDate = (iso: string) => new Date(iso).toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit" });

// HLTV-style movement since the last update: positive = climbed.
function Movement({ delta }: { delta: number }) {
  if (delta === 0) return <span className="mmst-move">–</span>;
  return <span className={`mmst-move ${delta > 0 ? "mmst-move--up" : "mmst-move--down"}`}>{delta > 0 ? `+${delta}` : delta}</span>;
}

interface FranchiseStat {
  franchise: Franchise;
  /** each movie in the series, with its stats if it currently counts (see buildFranchises) */
  entries: { itemId: string; stat: ItemStat | null }[];
  rated: number;
  average: number;
}

// Scores each movie series by the average of its movies' averages. A movie only counts if it
// would be in the movie ranking itself (same minimum-ratings rule), so one person's rating
// can't carry a whole series either.
function buildFranchises(stats: ItemStat[], includedCount: number) {
  const min = Math.min(MIN_VOTES.movie, Math.max(includedCount, 1));
  const byId = new Map(stats.map((s) => [s.itemId, s]));
  const all: FranchiseStat[] = FRANCHISES.map((franchise) => {
    const entries = franchise.itemIds.map((itemId) => {
      const stat = byId.get(itemId);
      return { itemId, stat: stat && stat.votes.length >= min ? stat : null };
    });
    const scores = entries.flatMap((e) => (e.stat ? [e.stat.average] : []));
    const average = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    return { franchise, entries, rated: scores.length, average };
  });
  const ranked = all
    .filter((f) => f.rated >= FRANCHISE_MIN_RATED)
    .sort((a, b) => b.average - a.average || b.rated - a.rated || a.franchise.name.localeCompare(b.franchise.name));
  const waiting = all
    .filter((f) => f.rated < FRANCHISE_MIN_RATED)
    .sort((a, b) => b.rated - a.rated || a.franchise.name.localeCompare(b.franchise.name));
  return { ranked, waiting };
}

export default function MarvelStats({ watched, posters }: Props) {
  const [stats, setStats] = useState<ItemStat[]>([]);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  // Days until the next update, worked out once when the data arrives (not during render).
  const [daysToUpdate, setDaysToUpdate] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<View>("movie");
  // Single-title lists use this; the series view ranks movies, so it falls back to "movie".
  const media: MediaType = view === "tv" ? "tv" : "movie";
  const [mode, setMode] = useState<Mode>("ranking");
  // userIds left out of the averages; local to this visit.
  const [excluded, setExcluded] = useState<Set<string>>(() => new Set());

  // Fetched each time the tab opens, so it reflects the latest tier-list edits.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/watchlist/stats")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data) => {
        if (cancelled) return;
        setStats(data.items ?? []);
        setSnapshot(data.snapshot ?? null);
        if (data.snapshot) {
          setDaysToUpdate(Math.max(0, Math.ceil((new Date(data.snapshot.nextAt).getTime() - Date.now()) / DAY_MS)));
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Everyone who has ranked anything, for the include/exclude buttons; you first, then by name.
  const people = useMemo(() => {
    const byId = new Map<string, { userId: string; name: string; mine: boolean }>();
    for (const s of stats) for (const v of s.votes) byId.set(v.userId, { userId: v.userId, name: v.name, mine: v.mine });
    return [...byId.values()].sort((a, b) => Number(b.mine) - Number(a.mine) || a.name.localeCompare(b.name));
  }, [stats]);
  const includedCount = people.filter((p) => !excluded.has(p.userId)).length;
  const minVotes = Math.min(MIN_VOTES[media], Math.max(includedCount, 1));

  const lists = useMemo(
    () => buildLists(withoutExcluded(stats, excluded), media, includedCount),
    [stats, excluded, media, includedCount]
  );

  const franchises = useMemo(
    () => buildFranchises(withoutExcluded(stats, excluded), includedCount),
    [stats, excluded, includedCount]
  );

  // Re-rank the last update with today's filters (same people excluded, same view), so an
  // arrow only reflects how the tier lists changed — not a filter you just toggled. Keyed by
  // item id, or by series id in the series view.
  const previousRank = useMemo(() => {
    if (!snapshot) return null;
    const prevStats = withoutExcluded(snapshot.items, excluded);
    const ids =
      view === "franchise"
        ? buildFranchises(prevStats, includedCount).ranked.map((f) => f.franchise.id)
        : buildLists(prevStats, media, includedCount).ranked.map((s) => s.itemId);
    return new Map(ids.map((id, i) => [id, i]));
  }, [snapshot, excluded, view, media, includedCount]);

  // undefined = no snapshot to compare with (no arrow at all). An item that wasn't ranked at
  // the last update counts as having come from just below the bottom of today's list: with
  // 49 ranked movies, a newcomer at #15 shows +35 (from #50).
  const movementOf = (id: string, index: number, total: number): number | undefined => {
    if (!previousRank) return undefined;
    const before = previousRank.get(id) ?? total;
    return before - index;
  };

  const togglePerson = (userId: string) => {
    setExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      // Keep at least one person in, otherwise every list would be empty.
      else if (includedCount > 1) next.add(userId);
      return next;
    });
  };

  type Variant = "top" | "bottom" | "plain" | "waiting";

  const renderRow = (s: ItemStat, rank: number | null, variant: Variant, movement?: number) => {
    const item = ITEM_MAP[s.itemId];
    // Titles the viewer hasn't watched yet are spoilers — keep the spot and score, hide the rest.
    const unlocked = watched.has(s.itemId);
    const poster = unlocked ? posters[s.itemId] : undefined;
    const showGap = mode === "disagree";
    const high = Math.max(...s.votes.map((v) => v.score));
    const low = Math.min(...s.votes.map((v) => v.score));
    return (
      <div key={s.itemId} className={`mmst-row mmst-row--${variant}${unlocked ? "" : " mmst-row--hidden"}`}>
        <span className="mmst-rank">{rank === null ? "–" : variant === "top" && !showGap ? MEDALS[rank - 1] : rank}</span>
        <span className="mmst-thumb">
          {poster ? (
            <Image src={poster} alt="" fill sizes="40px" className="mmst-thumb-img" unoptimized />
          ) : unlocked ? (
            item.mediaType === "tv" ? <IconDeviceTv style={ICON_STYLE} /> : <IconMovie style={ICON_STYLE} />
          ) : (
            <IconLock style={ICON_STYLE} />
          )}
        </span>
        <div className="mmst-body">
          <span className="mmst-title">{unlocked ? item.title : "Ukryte — jeszcze tego nie obejrzałeś/aś"}</span>
          <div className="mmst-votes">
            {s.votes.map((v) => {
              // In "Różnice" mode, mark who liked it most and least.
              const side = showGap && high !== low ? (v.score === high ? " mmst-vote--high" : v.score === low ? " mmst-vote--low" : "") : "";
              return (
                <span
                  key={v.userId}
                  className={`mmst-vote${v.mine ? " mmst-vote--mine" : ""}${v.tier === "best" ? " mmst-vote--best" : ""}${side}`}
                  title={`Tier: ${TIER_LABEL[v.tier] ?? v.tier}`}
                >
                  {v.name}: {formatScore(v.score)}
                </span>
              );
            })}
          </div>
        </div>
        <div className="mmst-score">
          {showGap ? (
            <>
              <span className="mmst-score-value mmst-score-value--gap">±{formatScore(spread(s))}</span>
              <span className="mmst-score-sub">średnia {formatScore(s.average)}</span>
            </>
          ) : (
            <>
              <span className="mmst-score-value">{formatScore(s.average)}</span>
              <span className="mmst-score-sub">
                {s.votes.length} {ratingsWord(s.votes.length)}
              </span>
            </>
          )}
        </div>
        {movement !== undefined && <Movement delta={movement} />}
      </div>
    );
  };

  // Top HIGHLIGHT get medals, bottom HIGHLIGHT go red; with a short list the top wins any overlap.
  const variantAt = (index: number, total: number): Variant =>
    index < HIGHLIGHT ? "top" : index >= total - HIGHLIGHT ? "bottom" : "plain";

  const mediaWord = media === "movie" ? "filmów" : "seriali";

  const renderRanking = () => (
    <>
      <div className="mmw-phase-block mmst-list">
        <h4 className="mmw-phase-title">
          {media === "movie" ? "🎬 Ranking filmów" : "📺 Ranking seriali"}
          <span className="mmst-count">{lists.ranked.length}</span>
        </h4>
        {snapshot && (
          <p className="mmst-note mmst-update">
            Zmiany pozycji względem aktualizacji z {formatDate(snapshot.takenAt)} · następna{" "}
            {daysToUpdate <= 0 ? "przy następnym wejściu" : `za ${daysToUpdate} ${daysToUpdate === 1 ? "dzień" : "dni"}`}
          </p>
        )}
        {lists.ranked.length === 0 ? (
          <p className="mmst-note">
            {minVotes > 1
              ? `Żaden film nie ma jeszcze ocen od co najmniej ${minVotes} osób.`
              : `Nikt jeszcze nie ułożył ${mediaWord} w tier liście.`}
          </p>
        ) : (
          lists.ranked.map((s, i) => renderRow(s, i + 1, variantAt(i, lists.ranked.length), movementOf(s.itemId, i, lists.ranked.length)))
        )}
      </div>
      {lists.waiting.length > 0 && (
        <details className="mmw-phase-block mmst-waiting">
          <summary className="mmst-waiting-summary">
            ⏳ Czekają na więcej ocen <span className="mmst-count">{lists.waiting.length}</span>
          </summary>
          <p className="mmst-note">
            Te tytuły mają mniej niż {minVotes} oceny, więc nie wchodzą jeszcze do rankingu.
          </p>
          {lists.waiting.map((s) => renderRow(s, null, "waiting"))}
        </details>
      )}
    </>
  );

  const renderFranchiseRow = (f: FranchiseStat, rank: number | null, variant: Variant, movement?: number) => {
    // Poster of the first watched movie in the series; unwatched movies stay hidden.
    const posterId = f.entries.find((e) => watched.has(e.itemId) && posters[e.itemId])?.itemId;
    return (
      <div key={f.franchise.id} className={`mmst-row mmst-row--${variant}`}>
        <span className="mmst-rank">{rank === null ? "–" : variant === "top" ? MEDALS[rank - 1] : rank}</span>
        <span className="mmst-thumb">
          {posterId ? (
            <Image src={posters[posterId]} alt="" fill sizes="40px" className="mmst-thumb-img" unoptimized />
          ) : (
            <IconMovie style={ICON_STYLE} />
          )}
        </span>
        <div className="mmst-body">
          <span className="mmst-title">{f.franchise.name}</span>
          <div className="mmst-votes">
            {f.entries.map((e) => {
              const unlocked = watched.has(e.itemId);
              return (
                <span
                  key={e.itemId}
                  className={`mmst-vote${e.stat ? "" : " mmst-vote--unrated"}`}
                  title={e.stat ? undefined : "Nie liczy się jeszcze — za mało ocen"}
                >
                  {unlocked ? ITEM_MAP[e.itemId].title : <IconLock style={ICON_STYLE} />}
                  {e.stat ? `: ${formatScore(e.stat.average)}` : unlocked ? ": —" : ""}
                </span>
              );
            })}
          </div>
        </div>
        <div className="mmst-score">
          <span className="mmst-score-value">{f.rated > 0 ? formatScore(f.average) : "—"}</span>
          <span className="mmst-score-sub">
            {f.rated}/{f.entries.length} ocenione
          </span>
        </div>
        {movement !== undefined && <Movement delta={movement} />}
      </div>
    );
  };

  const renderFranchises = () => (
    <>
      <div className="mmw-phase-block mmst-list">
        <h4 className="mmw-phase-title">
          🎞️ Ranking serii filmowych
          <span className="mmst-count">{franchises.ranked.length}</span>
        </h4>
        <p className="mmst-note mmst-update">
          Średnia z ocen filmów w serii. Seria wchodzi do rankingu, gdy ma co najmniej {FRANCHISE_MIN_RATED} ocenione filmy.
          {snapshot && ` Zmiany pozycji względem aktualizacji z ${formatDate(snapshot.takenAt)}.`}
        </p>
        {franchises.ranked.length === 0 ? (
          <p className="mmst-note">Żadna seria nie ma jeszcze {FRANCHISE_MIN_RATED} ocenionych filmów.</p>
        ) : (
          franchises.ranked.map((f, i) =>
            renderFranchiseRow(f, i + 1, variantAt(i, franchises.ranked.length), movementOf(f.franchise.id, i, franchises.ranked.length))
          )
        )}
      </div>
      {franchises.waiting.length > 0 && (
        <details className="mmw-phase-block mmst-waiting">
          <summary className="mmst-waiting-summary">
            ⏳ Czekają na więcej ocen <span className="mmst-count">{franchises.waiting.length}</span>
          </summary>
          {franchises.waiting.map((f) => renderFranchiseRow(f, null, "waiting"))}
        </details>
      )}
    </>
  );

  const renderDisagree = () => (
    <div className="mmw-phase-block mmst-list">
      <h4 className="mmw-phase-title">
        ⚔️ Największe różnice zdań
        <span className="mmst-count">{lists.disagree.length}</span>
      </h4>
      <p className="mmst-note">Tytuły, przy których wasze oceny najbardziej się rozjeżdżają. Liczba po prawej to różnica między najwyższą a najniższą oceną.</p>
      {lists.disagree.length === 0 ? (
        <p className="mmst-note">
          {includedCount < 2 ? "Zaznacz co najmniej 2 osoby, żeby porównać oceny." : `Brak ${mediaWord} ocenionych przez co najmniej 2 osoby.`}
        </p>
      ) : (
        lists.disagree.map((s, i) => renderRow(s, i + 1, "plain"))
      )}
    </div>
  );

  return (
    <div className="mmst-root">
      <style>{CSS}</style>
      <div className="mmw-phase-block mmst-header">
        <div className="mmst-header-top">
          <h4 className="mmw-phase-title">Statystyki</h4>
          <div className="mmst-toggles">
            <div className="mmst-toggle" role="tablist" aria-label="Rodzaj">
              {(["movie", "tv", "franchise"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={view === m}
                  className={`mmst-toggle-btn${view === m ? " mmst-toggle-btn--active" : ""}`}
                  onClick={() => setView(m)}
                >
                  {m === "movie" ? "Filmy" : m === "tv" ? "Seriale" : "Serie filmowe"}
                </button>
              ))}
            </div>
            {/* Różnice compares people per title, so it isn't offered for whole series. */}
            {view !== "franchise" && (
            <div className="mmst-toggle" role="tablist" aria-label="Widok">
              {(["ranking", "disagree"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  className={`mmst-toggle-btn${mode === m ? " mmst-toggle-btn--active" : ""}`}
                  onClick={() => setMode(m)}
                >
                  {m === "ranking" ? "Ranking" : "Różnice"}
                </button>
              ))}
            </div>
            )}
          </div>
        </div>
        {people.length > 1 && (
          <div className="mmst-people">
            <span className="mmst-people-label">Kto się liczy:</span>
            {people.map((p) => {
              const included = !excluded.has(p.userId);
              return (
                <button
                  key={p.userId}
                  type="button"
                  aria-pressed={included}
                  className={`mmst-person${included ? " mmst-person--on" : ""}`}
                  onClick={() => togglePerson(p.userId)}
                  disabled={included && includedCount <= 1}
                  title={included ? "Kliknij, żeby wykluczyć z rankingu" : "Kliknij, żeby przywrócić do rankingu"}
                >
                  {included ? "✓ " : ""}
                  {p.mine ? `${p.name} (Ty)` : p.name}
                </button>
              );
            })}
          </div>
        )}
        <p className="mmst-note">
          Średnia z tier list zaznaczonych osób. Każdy tier to przedział ocen, a kolejność w tierze się liczy: pierwszy od
          lewej dostaje górę przedziału, ostatni dół, reszta rozkłada się równo. BEST = 11/10. Filmy muszą mieć oceny od
          co najmniej {MIN_VOTES.movie} osób, serialom wystarczy {MIN_VOTES.tv}.
        </p>
      </div>

      {!loaded ? (
        <p className="mmst-empty">Ładowanie statystyk…</p>
      ) : failed ? (
        <p className="mmst-empty">Nie udało się wczytać statystyk — odśwież stronę.</p>
      ) : stats.length === 0 ? (
        <p className="mmst-empty">Nikt jeszcze nie ułożył niczego w tier liście.</p>
      ) : view === "franchise" ? (
        renderFranchises()
      ) : mode === "ranking" ? (
        renderRanking()
      ) : (
        renderDisagree()
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Styles — rendered inside .mmw-root, so the --mmw-* tokens resolve  */
/* ------------------------------------------------------------------ */

const CSS = `
.mmst-root {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.mmst-note {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.45;
  color: var(--mmw-text-secondary);
}

.mmst-empty {
  margin: 0;
  text-align: center;
  padding: 1.5rem 1rem;
  font-size: 0.82rem;
  color: var(--mmw-text-secondary);
  background: var(--mmw-surface-1);
  border: 0.5px solid var(--mmw-border);
  border-radius: var(--mmw-radius);
}

.mmst-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.5rem 0;
  border-top: 0.5px solid var(--mmw-border);
}

.mmst-row--hidden {
  opacity: 0.7;
}

.mmst-rank {
  flex: 0 0 1.4rem;
  text-align: center;
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--mmw-text-secondary);
}

.mmst-row--bottom .mmst-rank,
.mmst-row--bottom .mmst-score-value {
  color: var(--mmw-text-danger);
}

.mmst-row--top .mmst-score-value {
  color: var(--mmw-text-success);
}

.mmst-row--top .mmst-rank {
  font-size: 1.15rem;
}

.mmst-row--waiting {
  opacity: 0.55;
}

.mmst-thumb {
  position: relative;
  flex: 0 0 auto;
  width: 40px;
  height: 56px;
  border-radius: 5px;
  overflow: hidden;
  background: var(--mmw-surface-2);
  color: var(--mmw-text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.05rem;
}

.mmst-thumb-img {
  object-fit: cover;
}

.mmst-body {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.mmst-title {
  font-size: 0.88rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mmst-votes {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}

.mmst-vote {
  font-size: 0.68rem;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  background: var(--mmw-surface-2);
  border: 0.5px solid var(--mmw-border);
  color: var(--mmw-text-secondary);
}

.mmst-vote--mine {
  color: var(--mmw-text-success);
  border-color: var(--mmw-text-success);
}

.mmst-vote--best {
  background: var(--mmw-bg-warning);
  color: var(--mmw-text-warning);
}

.mmst-score {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 3.2rem;
}

.mmst-score-value {
  font-size: 1.15rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.mmst-score-value--gap {
  color: var(--mmw-text-warning);
}

.mmst-vote--high {
  color: var(--mmw-text-success);
  border-color: var(--mmw-text-success);
}

.mmst-vote--low {
  color: var(--mmw-text-danger);
  border-color: var(--mmw-text-danger);
}

.mmst-header {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.mmst-header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.mmst-toggles {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.mmst-toggle {
  display: inline-flex;
  background: var(--mmw-surface-2);
  border: 0.5px solid var(--mmw-border);
  border-radius: 999px;
  padding: 0.2rem;
}

.mmst-toggle-btn {
  border: none;
  background: none;
  color: var(--mmw-text-secondary);
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.35rem 0.8rem;
  border-radius: 999px;
  cursor: pointer;
}

.mmst-toggle-btn--active {
  background: var(--mmw-fill-accent);
  color: #fff;
}

.mmst-people {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.mmst-people-label {
  font-size: 0.75rem;
  color: var(--mmw-text-secondary);
  margin-right: 0.15rem;
}

.mmst-person {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
  border: 0.5px dashed var(--mmw-border);
  background: none;
  color: var(--mmw-text-secondary);
  text-decoration: line-through;
  cursor: pointer;
}

.mmst-person--on {
  border-style: solid;
  border-color: var(--mmw-fill-accent);
  background: var(--mmw-surface-2);
  color: var(--mmw-text-primary);
  text-decoration: none;
}

.mmst-person:disabled {
  cursor: not-allowed;
  opacity: 0.8;
}

.mmst-count {
  margin-left: 0.45rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--mmw-text-secondary);
}

.mmst-waiting-summary {
  cursor: pointer;
  font-size: 0.85rem;
  font-weight: 600;
  margin-bottom: 0.4rem;
}

.mmst-waiting[open] .mmst-waiting-summary {
  margin-bottom: 0.5rem;
}

.mmst-vote--unrated {
  opacity: 0.6;
  border-style: dashed;
}

.mmst-update {
  margin-bottom: 0.2rem;
}

.mmst-move {
  flex: 0 0 2.3rem;
  text-align: right;
  font-size: 0.78rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--mmw-text-secondary);
}

.mmst-move--up {
  color: var(--mmw-text-success);
}

.mmst-move--down {
  color: var(--mmw-text-danger);
}

.mmst-score-sub {
  font-size: 0.66rem;
  color: var(--mmw-text-secondary);
}
`;
