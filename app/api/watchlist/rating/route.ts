// app/api/watchlist/rating/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { ITEM_MAP, isTierable, isValidRating, tierForRating } from '@/lib/marvel-watchlist-data'

// Sets a typed rating (in tenths, 10–100). The rating decides the tier, so the item
// moves to whichever tier band the number falls in — the number always wins over
// where it was dropped. Clearing a rating is done by unranking via /api/watchlist/tier.
export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('auth_token')?.value
    const payload = token ? verifyToken(token) : null

    if (!payload) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { itemId, rating } = body

    const item = typeof itemId === 'string' ? ITEM_MAP[itemId] : undefined
    if (!item || !isTierable(item)) {
      return NextResponse.json(
        { error: 'itemId must be a known watchlist item that can be ranked' },
        { status: 400 }
      )
    }

    if (!isValidRating(rating)) {
      return NextResponse.json(
        { error: 'rating must be a whole number of tenths from 10 to 100' },
        { status: 400 }
      )
    }

    const tier = tierForRating(rating)

    // Among equal ratings, newcomers go after the ones already there.
    const last = await prisma.watchedItem.findFirst({
      where: { userId: payload.userId, tier, itemId: { not: itemId } },
      orderBy: { order: 'desc' },
      select: { order: true },
    })

    const result = await prisma.watchedItem.updateMany({
      where: { userId: payload.userId, itemId },
      data: { tier, rating, order: (last?.order ?? -1) + 1 },
    })

    if (result.count === 0) {
      return NextResponse.json(
        { error: 'Item must be marked watched before it can be rated' },
        { status: 400 }
      )
    }

    return NextResponse.json({ success: true, tier, rating })
  } catch (error) {
    console.error('POST /api/watchlist/rating error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
