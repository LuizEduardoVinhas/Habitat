import { Icon } from './Icon'

// Marca do Habitat: broto em selo quente + nome em Fraunces.
export function BrandMark({ tone = 'light', size = 'md' }: { tone?: 'light' | 'dark', size?: 'md' | 'lg' }) {
  const tile = size === 'lg' ? 'h-14 w-14 rounded-2xl' : 'h-9 w-9 rounded-xl'
  const iconSize = size === 'lg' ? 'h-8 w-8' : 'h-5 w-5'
  const text = size === 'lg' ? 'text-3xl' : 'text-xl'
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={`flex shrink-0 items-center justify-center bg-accent-700 text-white shadow-soft ${tile}`} aria-hidden="true">
        <Icon name="sprout" className={iconSize} />
      </span>
      <span className={`font-display font-semibold tracking-tight ${text} ${tone === 'dark' ? 'text-white' : 'text-brand-800'}`}>
        Habitat
      </span>
    </span>
  )
}
