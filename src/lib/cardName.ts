// The short name printed on a card: usually the surname.
const OVERRIDES: Record<string, string> = {
  'Cristiano Ronaldo': 'Ronaldo',
  'John Obi Mikel': 'Mikel',
  'Thiago Alcantara': 'Thiago',
  'Thiago Silva': 'T. Silva',
  'David Silva': 'D. Silva',
  'Jose Manuel Pinto': 'Pinto',
  'Alex Oxlade-Chamberlain': 'Oxlade',
  'Mounir El Hamdaoui': 'El Hamdaoui',
  'Stephan El Shaarawy': 'El Shaarawy',
}

const PARTICLES = new Set(['van', 'de', 'di', 'da', 'dos', 'del', 'der', 'ter', 'den'])

/**
 * Override if present; otherwise the last word plus any particles before it
 * ("van der Sar"), with the first letter capitalised.
 */
export function cardName(fullName: string): string {
  const override = OVERRIDES[fullName]
  if (override) return override
  const words = fullName.trim().split(/\s+/)
  let start = words.length - 1
  while (start > 1 && PARTICLES.has(words[start - 1].toLowerCase())) start--
  if (start === 1 && words.length > 2 && PARTICLES.has(words[0].toLowerCase())) start = 0
  const name = words.slice(start).join(' ')
  return name.charAt(0).toUpperCase() + name.slice(1)
}
