import { useId } from 'react'
import { resolveClassAsset } from '../../../theme/classAssets'
import { RPG_CLASS_BACKGROUNDS } from '../../../theme/rpgClassBackgrounds'
import { useTheme } from '../../../theme/ThemeContext'
import { Icon } from '../../components/Icon/Icon'
import { IconButton } from '../../components/IconButton/IconButton'
import { RpgFrame } from '../../components/RpgFrame/RpgFrame'
import { RpgHealthBar } from '../../components/RpgHealthBar/RpgHealthBar'
import { Tooltip } from '../../components/Tooltip/Tooltip'
import { RpgCharacterPortrait } from '../RpgCharacterPortrait/RpgCharacterPortrait'
import './RpgCharacterCard.css'

export type RpgCharacterCardProps = {
  name: string
  summary: string
  subtitle?: string
  portrait?: string | null
  classId?: string | null
  currentHp: number | null
  maxHp: number | null
  hpLabel: string
  temporaryHp?: number
  temporaryHpLabel?: string
  openLabel: string
  favoriteLabel: string
  unavailableLabel: string
  editLabel: string
  duplicateLabel: string
  deleteLabel: string
  onOpen?: () => void
  onEdit?: () => void
  onDuplicate?: () => void
  onDelete?: () => void
  favorite?: boolean
  onFavorite?: () => void
}

export const RpgCharacterCard = ({
  name, summary, subtitle, portrait, classId, currentHp, maxHp, hpLabel, temporaryHp, temporaryHpLabel, openLabel,
  favoriteLabel, unavailableLabel, editLabel, duplicateLabel, deleteLabel,
  onOpen, onEdit, onDuplicate, onDelete, favorite = false, onFavorite,
}: RpgCharacterCardProps) => {
  const detailsId = useId()
  const theme = useTheme()
  const backgrounds = theme ? theme.theme.assets?.classCardBackgrounds : RPG_CLASS_BACKGROUNDS
  const background = resolveClassAsset(backgrounds, classId)
  return (
    <RpgFrame
      className={`ds-rpg-character${background ? ' ds-rpg-character--has-background' : ''}`}
      onClick={onOpen ? (event) => {
        if (event.target instanceof Element && !event.target.closest('button, a, input, select, textarea')) onOpen()
      } : undefined}
    >
      {background && (
        <span className="ds-rpg-character__background" aria-hidden="true">
          <span style={{ backgroundImage: `url(${JSON.stringify(background)})` }} />
        </span>
      )}
      <button className="ds-rpg-character__main" type="button" onClick={onOpen} aria-label={openLabel} aria-describedby={detailsId} disabled={!onOpen}>
        <RpgCharacterPortrait className="ds-rpg-character__portrait" src={portrait} />
        <span className="ds-rpg-character__details">
          <span className="ds-rpg-character__name" title={name}>{name}</span>
          <span className="ds-rpg-character__summary" title={subtitle ? `${summary} · ${subtitle}` : summary}>
            {summary}{subtitle ? ` · ${subtitle}` : ''}
          </span>
          <RpgHealthBar label={hpLabel} labelVariant="heart" compact current={currentHp} max={maxHp} temporary={temporaryHp} temporaryLabel={temporaryHpLabel} />
        </span>
        <span id={detailsId} hidden>{summary}{subtitle ? `. ${subtitle}` : ''}. {hpLabel}: {currentHp !== null && maxHp !== null ? `${currentHp} / ${maxHp}` : '—'}{temporaryHp && temporaryHpLabel ? `. ${temporaryHpLabel}: ${temporaryHp}` : ''}</span>
      </button>
      <div className="ds-rpg-character__actions">
        <Tooltip content={onFavorite ? favoriteLabel : unavailableLabel}>
          <IconButton
            className={`ds-rpg-character__favorite${favorite ? ' is-favorite' : ''}`}
            variant="secondary"
            icon={<Icon name="star" />}
            aria-label={onFavorite ? favoriteLabel : `${favoriteLabel}. ${unavailableLabel}`}
            aria-disabled={!onFavorite || undefined}
            aria-pressed={onFavorite ? favorite : undefined}
            title={onFavorite ? favoriteLabel : unavailableLabel}
            onClick={(event) => onFavorite ? onFavorite() : event.currentTarget.focus()}
          />
        </Tooltip>
        {onEdit && <IconButton variant="secondary" icon={<Icon name="edit" />} aria-label={editLabel} title={editLabel} onClick={onEdit} />}
        {onDuplicate && <IconButton variant="secondary" icon={<Icon name="duplicate" />} aria-label={duplicateLabel} title={duplicateLabel} onClick={onDuplicate} />}
        {onDelete && <IconButton variant="danger" icon={<Icon name="delete" />} aria-label={deleteLabel} title={deleteLabel} onClick={onDelete} />}
      </div>
    </RpgFrame>
  )
}
