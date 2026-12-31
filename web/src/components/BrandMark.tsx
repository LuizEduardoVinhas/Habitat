// Marca oficial do Habitat: flor de mangue (habitat-symbol.webp) + nome + subtítulo.
export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <img
        alt=""
        aria-hidden="true"
        className={compact ? 'h-9 w-9 shrink-0 rounded-xl object-contain' : 'h-11 w-11 shrink-0 rounded-xl object-contain'}
        height={compact ? 36 : 44}
        src="/img/habitat-symbol.webp"
        width={compact ? 36 : 44}
      />
      <span className="flex flex-col leading-tight">
        <span className={`font-display font-semibold tracking-tight text-nature-botanic ${compact ? 'text-lg' : 'text-xl'}`}>
          Habitat
        </span>
        {!compact && (
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-boutique-text/75">
            Ecossistema de ensino
          </span>
        )}
      </span>
    </span>
  )
}
