import type { CompanionCharacter } from '../types/companion'

export type CompanionAvatarProps = {
  character: CompanionCharacter
}

export const CompanionAvatar = ({ character }: CompanionAvatarProps) => {
  return (
    <span className="companion-avatar-wrap" aria-hidden="true">
      <img
        className="companion-avatar"
        src={character.avatar}
        alt=""
        width={48}
        height={48}
        decoding="async"
      />
    </span>
  )
}
