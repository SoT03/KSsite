// app/api/watchlist/stats/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { ITEM_MAP, isTierable, tierScore } from '@/lib/marvel-watchlist-data'

interface Vote {
  userId: string
  name: string
  mine: boolean
  tier: string
  score: number
}

// What a RankingSnapshot stores: just enough to re-rank it the same way as the live data.
interface SnapshotItem {
  itemId: string
  votes: { userId: string; tier: string; score: number }[]
}

// The "update" cadence, HLTV-style: the ranking itself stays live, but the +/- movement
// arrows compare against the most recent snapshot, and a new one is taken every 2 weeks.
const SNAPSHOT_INTERVAL_MS = 14 * 24 * 60 * 60 * 1000

const isSnapshotItems = (data: unknown): data is SnapshotItem[] =>
  Array.isArray(data) && data.every((d) => typeof d?.itemId === 'string' && Array.isArray(d?.votes))

// Returns the latest snapshot, first taking a new one from `current` if the latest is 2+
// weeks old (or there is none yet). Taken lazily on read, so it needs no cron job. Any
// failure — e.g. the RankingSnapshot migration not applied yet — just means no arrows.
async function latestSnapshot(current: SnapshotItem[]) {
  try {
    let latest = await prisma.rankingSnapshot.findFirst({ orderBy: { takenAt: 'desc' } })
    if (!latest || Date.now() - latest.takenAt.getTime() >= SNAPSHOT_INTERVAL_MS) {
      latest = await prisma.rankingSnapshot.create({ data: { data: current as unknown as object } })
    }
    if (!isSnapshotItems(latest.data)) return null
    return {
      takenAt: latest.takenAt.toISOString(),
      nextAt: new Date(latest.takenAt.getTime() + SNAPSHOT_INTERVAL_MS).toISOString(),
      items: latest.data.map((d) => ({
        itemId: d.itemId,
        average: d.votes.reduce((sum, v) => sum + v.score, 0) / Math.max(d.votes.length, 1),
        // name/mine aren't stored — the client only uses userId, tier and score to re-rank.
        votes: d.votes.map((v) => ({ ...v, name: '', mine: false })),
      })),
    }
  } catch (error) {
    console.error('GET /api/watchlist/stats snapshot error:', error)
    return null
  }
}

// Every user's tier placements turned into scores (see tierScore), grouped per item, so
// the Statistics tab can rank by average. Like /api/survey this returns everyone's data;
// spoiler filtering happens client-side against the viewer's own watch progress.
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth_token')?.value
    const payload = token ? verifyToken(token) : null

    if (!payload) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const rows = await prisma.watchedItem.findMany({
      where: { tier: { not: null } },
      include: { user: { select: { name: true } } },
    })

    // Group into one lane per (user, tier), mirroring what each person sees on their board.
    const lanes = new Map<string, typeof rows>()
    for (const row of rows) {
      const item = ITEM_MAP[row.itemId]
      if (!item || !isTierable(item)) continue
      const key = `${row.userId}\u0000${row.tier}`
      const lane = lanes.get(key)
      if (lane) lane.push(row)
      else lanes.set(key, [row])
    }

    const votesByItem = new Map<string, Vote[]>()
    for (const lane of lanes.values()) {
      // Same left-to-right order as the board; itemId breaks ties so the result is stable.
      lane.sort((a, b) => a.order - b.order || a.itemId.localeCompare(b.itemId))
      lane.forEach((row, index) => {
        const score = tierScore(row.tier!, index, lane.length)
        if (score === null) return
        const votes = votesByItem.get(row.itemId) ?? []
        votes.push({ userId: row.userId, name: row.user.name, mine: row.userId === payload.userId, tier: row.tier!, score })
        votesByItem.set(row.itemId, votes)
      })
    }

    const items = [...votesByItem.entries()].map(([itemId, votes]) => ({
      itemId,
      average: votes.reduce((sum, v) => sum + v.score, 0) / votes.length,
      votes: votes.sort((a, b) => a.name.localeCompare(b.name)),
    }))

    const snapshot = await latestSnapshot(
      items.map((i) => ({ itemId: i.itemId, votes: i.votes.map((v) => ({ userId: v.userId, tier: v.tier, score: v.score })) }))
    )

    return NextResponse.json({ items, snapshot })
  } catch (error) {
    console.error('GET /api/watchlist/stats error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
