export type CardTier = 'gold' | 'silver' | 'bronze'

/** Gold 80+, silver 75–79, bronze 74 and below. */
export function cardTier(rating: number): CardTier {
  if (rating >= 80) return 'gold'
  if (rating >= 75) return 'silver'
  return 'bronze'
}
