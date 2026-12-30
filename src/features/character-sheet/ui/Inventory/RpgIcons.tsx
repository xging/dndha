import type { ItemDefinition } from '../../compendium'
import type { InventoryItemRecord } from '../../domain/character'

export type RpgIconId =
  | 'sword'
  | 'dagger'
  | 'axe'
  | 'bow'
  | 'staff'
  | 'armor-light'
  | 'armor-heavy'
  | 'shield'
  | 'potion-red'
  | 'potion-green'
  | 'rations'
  | 'kit'
  | 'ring'
  | 'bag-magic'
  | 'backpack'
  | 'torch'
  | 'rope'
  | 'tools'
  | 'scroll'
  | 'gem'
  | 'key'
  | 'misc'

export const RPG_ICON_OPTIONS: readonly { id: RpgIconId; label: string }[] = [
  { id: 'sword', label: 'Sword' },
  { id: 'dagger', label: 'Dagger' },
  { id: 'axe', label: 'Axe' },
  { id: 'bow', label: 'Bow' },
  { id: 'staff', label: 'Staff' },
  { id: 'armor-light', label: 'Light Armor' },
  { id: 'armor-heavy', label: 'Heavy Armor' },
  { id: 'shield', label: 'Shield' },
  { id: 'potion-red', label: 'Health Potion' },
  { id: 'potion-green', label: 'Elixir' },
  { id: 'rations', label: 'Rations' },
  { id: 'kit', label: 'Healer Kit' },
  { id: 'ring', label: 'Ring' },
  { id: 'bag-magic', label: 'Magic Bag' },
  { id: 'backpack', label: 'Backpack' },
  { id: 'torch', label: 'Torch' },
  { id: 'rope', label: 'Rope' },
  { id: 'tools', label: 'Tools' },
  { id: 'scroll', label: 'Scroll' },
  { id: 'gem', label: 'Gem' },
  { id: 'key', label: 'Key' },
  { id: 'misc', label: 'Relic' },
]

export const resolveItemIconId = (
  item: InventoryItemRecord,
  catalogItem: ItemDefinition | null,
): RpgIconId => {
  if (item.customIconId && RPG_ICON_OPTIONS.some((opt) => opt.id === item.customIconId)) {
    return item.customIconId as RpgIconId
  }
  if (!catalogItem) return 'misc'

  const id = catalogItem.id
  if (id === 'dagger') return 'dagger'
  if (id === 'handaxe') return 'axe'
  if (id === 'shortbow' || id === 'longbow' || id === 'light-crossbow') return 'bow'
  if (id === 'quarterstaff') return 'staff'
  if (catalogItem.category === 'Weapons') return 'sword'

  if (id === 'shield' || catalogItem.type === 'Shield') return 'shield'
  if (catalogItem.category === 'Armor') {
    return catalogItem.type.toLowerCase().includes('heavy') ||
      catalogItem.type.toLowerCase().includes('medium')
      ? 'armor-heavy'
      : 'armor-light'
  }

  if (id === 'potion-of-healing' || id === 'potion-of-greater-healing') return 'potion-red'
  if (id === 'antitoxin') return 'potion-green'
  if (id === 'healers-kit') return 'kit'
  if (id === 'rations') return 'rations'
  if (id === 'bag-of-holding') return 'bag-magic'
  if (id === 'torch' || id === 'tinderbox') return 'torch'
  if (id === 'rope-50ft') return 'rope'
  if (id === 'backpack' || id === 'explorer-pack' || id === 'dungeoneers-pack' || id === 'bedroll' || id === 'waterskin') {
    return 'backpack'
  }
  if (catalogItem.category === 'Tools') return 'tools'
  if (catalogItem.category === 'Magic Items') return 'gem'
  if (catalogItem.category === 'Potions') return 'potion-red'
  if (catalogItem.category === 'Consumables') return 'rations'

  return 'misc'
}

export const RpgItemIcon = ({
  iconId,
  className = 'rpg-icon',
}: {
  iconId: RpgIconId
  className?: string
}) => {
  switch (iconId) {
    case 'sword':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M25 5l2 2-11 11-2-2L25 5z" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />
          <path d="M25 5l2 2-1 3-3-3 2-2z" fill="#f8fafc" />
          <path d="M10 15l7 7-2 2-7-7 2-2z" fill="#d4af37" stroke="#8a6d1c" strokeWidth="1" />
          <path d="M10 20l2 2-4 4-2-2 4-4z" fill="#7c4a2d" />
          <circle cx="6.5" cy="25.5" r="2" fill="#d4af37" />
        </svg>
      )
    case 'dagger':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M23 9l-8 10-3-3 10-8 1 1z" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />
          <path d="M10 16l6 6-1.5 1.5-6-6L10 16z" fill="#c08457" />
          <path d="M9.5 20.5l2 2-3.5 3.5-2-2 3.5-3.5z" fill="#6b3e26" />
        </svg>
      )
    case 'axe':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M8 24L22 10" stroke="#8b5a2b" strokeWidth="3" strokeLinecap="round" />
          <path d="M17 7c4 0 8 3 8 7-3 1-6 0-8-2V7z" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />
          <path d="M15 11l3 3" stroke="#94a3b8" strokeWidth="1.5" />
        </svg>
      )
    case 'bow':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M10 6c8 4 8 16 0 20" fill="none" stroke="#a16207" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="10" y1="6" x2="10" y2="26" stroke="#e2e8f0" strokeWidth="1.2" />
          <line x1="8" y1="16" x2="25" y2="16" stroke="#cbd5e1" strokeWidth="1.6" />
          <polygon points="26,16 22,13.5 22,18.5" fill="#94a3b8" />
        </svg>
      )
    case 'staff':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <line x1="8" y1="26" x2="21" y2="11" stroke="#8b5a2b" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="22.5" cy="9.5" r="4" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1.4" />
          <circle cx="22.5" cy="9.5" r="1.5" fill="#f0f9ff" />
        </svg>
      )
    case 'armor-light':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M11 7l5 3 5-3 4 4-3 5v10H10V16l-3-5 4-4z" fill="#92400e" stroke="#d97706" strokeWidth="1.3" />
          <line x1="16" y1="10" x2="16" y2="26" stroke="#fbbf24" strokeWidth="1.2" />
        </svg>
      )
    case 'armor-heavy':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M10 6l6 3 6-3 5 5-3 5v10H8V16l-3-5 5-5z" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="1.3" />
          <path d="M11 14h10M11 19h10" stroke="#475569" strokeWidth="1.4" />
        </svg>
      )
    case 'shield':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 5l10 4v7c0 6-4.5 9.5-10 11-5.5-1.5-10-5-10-11V9l10-4z" fill="#64748b" stroke="#d4af37" strokeWidth="1.8" />
          <path d="M16 8v16M9 14h14" stroke="#cbd5e1" strokeWidth="1.4" />
        </svg>
      )
    case 'potion-red':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="13" y="5" width="6" height="4" rx="1" fill="#a16207" />
          <path d="M13 9h6v3l5 6a6 6 0 01-5 9h-6a6 6 0 01-5-9l5-6V9z" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.3" />
          <circle cx="14" cy="19" r="1.5" fill="#fecaca" />
        </svg>
      )
    case 'potion-green':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="13" y="5" width="6" height="4" rx="1" fill="#a16207" />
          <path d="M13 9h6v3l5 6a6 6 0 01-5 9h-6a6 6 0 01-5-9l5-6V9z" fill="#16a34a" stroke="#86efac" strokeWidth="1.3" />
          <circle cx="18" cy="20" r="1.5" fill="#dcfce7" />
        </svg>
      )
    case 'rations':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="16" cy="18" rx="9" ry="6" fill="#b45309" stroke="#f59e0b" strokeWidth="1.3" />
          <path d="M11 16c2-2 8-2 10 0" stroke="#fde68a" strokeWidth="1.4" fill="none" />
        </svg>
      )
    case 'kit':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="6" y="10" width="20" height="15" rx="3" fill="#7f1d1d" stroke="#f87171" strokeWidth="1.3" />
          <path d="M12 10V8a4 4 0 018 0v2" fill="none" stroke="#fca5a5" strokeWidth="1.6" />
          <path d="M16 14v7M12.5 17.5h7" stroke="#fef2f2" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )
    case 'ring':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="18" r="7" fill="none" stroke="#eab308" strokeWidth="3" />
          <polygon points="16,6 20,10 16,13 12,10" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1" />
        </svg>
      )
    case 'bag-magic':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M12 7h8l-1 4h-6l-1-4z" fill="#a855f7" />
          <path d="M11 11h10l4 9a6 6 0 01-6 7h-6a6 6 0 01-6-7l4-9z" fill="#6b21a8" stroke="#d8b4fe" strokeWidth="1.3" />
          <path d="M16 15l1.3 2.7 2.7 1.3-2.7 1.3L16 23l-1.3-2.7L12 19l2.7-1.3L16 15z" fill="#fde047" />
        </svg>
      )
    case 'backpack':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M11 9V7a5 5 0 0110 0v2" fill="none" stroke="#b45309" strokeWidth="2" />
          <rect x="7" y="9" width="18" height="17" rx="4" fill="#92400e" stroke="#d97706" strokeWidth="1.3" />
          <rect x="10" y="16" width="12" height="7" rx="2" fill="#78350f" stroke="#f59e0b" strokeWidth="1" />
        </svg>
      )
    case 'torch':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 5c3 3 4 6 2 9-1 1-3 1-4 0-2-3-1-6 2-9z" fill="#f97316" stroke="#fde047" strokeWidth="1.2" />
          <rect x="13" y="14" width="6" height="3" rx="1" fill="#64748b" />
          <path d="M14.5 17h3l-0.8 9h-1.4l-0.8-9z" fill="#8b5a2b" />
        </svg>
      )
    case 'rope':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="16" cy="16" rx="8" ry="9" fill="none" stroke="#d97706" strokeWidth="3.2" />
          <ellipse cx="16" cy="16" rx="4.5" ry="5.5" fill="none" stroke="#f59e0b" strokeWidth="1.8" />
        </svg>
      )
    case 'tools':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M8 24L20 12" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M19 7a5 5 0 006 6l-3 3-6-6 3-3z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.1" />
        </svg>
      )
    case 'scroll':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="8" y="7" width="16" height="18" rx="2" fill="#fef3c7" stroke="#d97706" strokeWidth="1.4" />
          <path d="M11 12h10M11 16h10M11 20h6" stroke="#92400e" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )
    case 'gem':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <polygon points="16,5 25,13 16,27 7,13" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.4" />
          <polyline points="7,13 16,16 25,13" fill="none" stroke="#e0f2fe" strokeWidth="1.2" />
        </svg>
      )
    case 'key':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="11" cy="14" r="5" fill="none" stroke="#eab308" strokeWidth="2.5" />
          <path d="M16 14h10M22 14v4M25 14v3" stroke="#eab308" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
    case 'misc':
    default:
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="7" y="10" width="18" height="14" rx="2.5" fill="#78350f" stroke="#d4af37" strokeWidth="1.5" />
          <path d="M7 15h18" stroke="#d4af37" strokeWidth="1.5" />
          <rect x="14" y="13" width="4" height="5" rx="1" fill="#facc15" />
        </svg>
      )
  }
}

export const ShortTabIcon = ({
  tab,
}: {
  tab: 'character' | 'spells' | 'skills' | 'inventory'
}) => {
  switch (tab) {
    case 'character':
      return (
        <svg viewBox="0 0 24 24" className="short-tab-svg" aria-hidden="true">
          <circle cx="12" cy="7" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M5 20c0-3.8 3.1-6.5 7-6.5s7 2.7 7 6.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'spells':
      return (
        <svg viewBox="0 0 24 24" className="short-tab-svg" aria-hidden="true">
          <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      )
    case 'skills':
      return (
        <svg viewBox="0 0 24 24" className="short-tab-svg" aria-hidden="true">
          <path d="M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7l7-4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 12l2 2 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'inventory':
      return (
        <svg viewBox="0 0 24 24" className="short-tab-svg" aria-hidden="true">
          <path d="M9 7V6a3 3 0 016 0v1" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <rect x="5" y="7" width="14" height="13" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 13h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
  }
}
