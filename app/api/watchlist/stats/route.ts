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

    return NextResponse.json({ items })
  } catch (error) {
    console.error('GET /api/watchlist/stats error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
