"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { IconDeviceTv, IconLock, IconMovie } from "@tabler/icons-react";
import { ITEM_MAP, TIERS } from "@/lib/marvel-watchlist-data";

const ICON_STYLE = { width: "1em", height: "1em" } as const;
type MediaType = "movie" | "tv";

// listSize = how many go in each of the best/worst lists. minVotes = how many people's
// ratings an item needs to be ranked: movies need 2, so one person's placement can't
// decide a movie's spot alone; series are watched less, so one rating is enough.
const RANKINGS: Record<MediaType, { listSize: number; minVotes: number }> = {
  movie: { listSize: 10, minVotes: 2 },
  tv: { listSize: 3, minVotes: 1 },
};

interface Vote {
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

function rankLists(stats: ItemStat[], mediaType: MediaType) {
  const { listSize, minVotes } = RANKINGS[mediaType];
  const eligible = stats.filter((s) => ITEM_MAP[s.itemId]?.mediaType === mediaType && s.votes.length >= minVotes);
  const title = (s: ItemStat) => ITEM_MAP[s.itemId].title;
  // Ties: more ratings first (a more trusted average), then more BEST picks, then title.
  const top = [...eligible]
    .sort((a, b) => b.average - a.average || b.votes.length - a.votes.length || bestCount(b) - bestCount(a) || title(a).localeCompare(title(b)))
    .slice(0, listSize);
  const topIds = new Set(top.map((s) => s.itemId));
  // With only a handful of ranked items, keep an item out of both lists at once.
  const worst = eligible
    .filter((s) => !topIds.has(s.itemId))
    .sort((a, b) => a.average - b.average || b.votes.length - a.votes.length || title(a).localeCompare(title(b)))
    .slice(0, listSize);
  return { top, worst };
}

export default function MarvelStats({ watched, posters }: Props) {
  const [stats, setStats] = useState<ItemStat[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  // Fetched each time the tab opens, so it reflects the latest tier-list edits.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/watchlist/stats")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data) => {
        if (!cancelled) setStats(data.items ?? []);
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

  const movies = useMemo(() => rankLists(stats, "movie"), [stats]);
  const series = useMemo(() => rankLists(stats, "tv"), [stats]);

  const renderRow = (s: ItemStat, rank: number) => {
    const item = ITEM_MAP[s.itemId];
    // Titles the viewer hasn't watched yet are spoilers — keep the spot and score, hide the rest.
    const unlocked = watched.has(s.itemId);
    const poster = unlocked ? posters[s.itemId] : undefined;
    return (
      <div key={s.itemId} className={`mmst-row${unlocked ? "" : " mmst-row--hidden"}`}>
        <span className="mmst-rank">{rank}</span>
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
            {s.votes.map((v) => (
              <span
                key={v.name}
                className={`mmst-vote${v.mine ? " mmst-vote--mine" : ""}${v.tier === "best" ? " mmst-vote--best" : ""}`}
                title={`Tier: ${TIER_LABEL[v.tier] ?? v.tier}`}
              >
                {v.name}: {formatScore(v.score)}
              </span>
            ))}
          </div>
        </div>
        <div className="mmst-score">
          <span className="mmst-score-value">{formatScore(s.average)}</span>
          <span className="mmst-score-sub">
            {s.votes.length} {ratingsWord(s.votes.length)}
          </span>
        </div>
      </div>
    );
  };

  const renderList = (heading: string, list: ItemStat[], modifier: "top" | "worst", emptyText: string) => (
    <div className={`mmw-phase-block mmst-list mmst-list--${modifier}`}>
      <h4 className="mmw-phase-title">{heading}</h4>
      {list.length === 0 ? <p className="mmst-note">{emptyText}</p> : list.map((s, i) => renderRow(s, i + 1))}
    </div>
  );

  const movieSize = RANKINGS.movie.listSize;
  const seriesSize = RANKINGS.tv.listSize;
  const movieEmpty = `Za mało filmów z ocenami od co najmniej ${RANKINGS.movie.minVotes} osób.`;
  const seriesEmpty = "Za mało ocenionych seriali.";

  return (
    <div className="mmst-root">
      <style>{CSS}</style>
      <div className="mmw-phase-block">
        <h4 className="mmw-phase-title">Statystyki</h4>
        <p className="mmst-note">
          Średnia z tier list wszystkich osób. Każdy tier to przedział ocen, a kolejność w tierze się liczy: pierwszy od
          lewej dostaje górę przedziału, ostatni dół, reszta rozkłada się równo. BEST = 11/10. Filmy muszą mieć
          oceny od co najmniej {RANKINGS.movie.minVotes} osób, serialom wystarczy {RANKINGS.tv.minVotes}.
        </p>
      </div>

      {!loaded ? (
        <p className="mmst-empty">Ładowanie statystyk…</p>
      ) : failed ? (
        <p className="mmst-empty">Nie udało się wczytać statystyk — odśwież stronę.</p>
      ) : stats.length === 0 ? (
        <p className="mmst-empty">Nikt jeszcze nie ułożył niczego w tier liście.</p>
      ) : (
        <>
          {renderList(`🏆 Top ${movieSize} filmów`, movies.top, "top", movieEmpty)}
          {renderList(`💀 ${movieSize} najgorszych filmów`, movies.worst, "worst", movieEmpty)}
          {renderList(`📺 Top ${seriesSize} seriale`, series.top, "top", seriesEmpty)}
          {renderList(`🥱 ${seriesSize} najgorsze seriale`, series.worst, "worst", seriesEmpty)}
        </>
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

.mmst-list--top .mmst-row:nth-of-type(1) .mmst-rank {
  color: var(--mmw-text-warning);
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

.mmst-list--top .mmst-score-value {
  color: var(--mmw-text-success);
}

.mmst-list--worst .mmst-score-value {
  color: var(--mmw-text-danger);
}

.mmst-score-sub {
  font-size: 0.66rem;
  color: var(--mmw-text-secondary);
}
`;
