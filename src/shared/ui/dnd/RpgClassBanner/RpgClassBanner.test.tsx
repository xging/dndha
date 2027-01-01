import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { RPG_CLASS_IDS } from './classBannerAssets'
import { RpgClassBanner } from './RpgClassBanner'

afterEach(cleanup)

describe('RpgClassBanner', () => {
  it.each(RPG_CLASS_IDS)('renders the corresponding banner for %s', (id) => {
    const { container } = render(<RpgClassBanner classId={`class.${id}`} />)
    expect(container.querySelector('img')?.getAttribute('src')).toContain(`${id}.webp`)
  })

  it('uses a neutral fallback for an unknown class', () => {
    const { container } = render(<RpgClassBanner classId="unknown" />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('svg')).toBeInTheDocument()
  })
})
