import React from 'react'
import { useTranslation } from 'react-i18next'
import { getOSImage, getOSName } from '@/utils/osImageHelper'
import { normalizeRegionCode } from '@/utils/statusFormat'

interface RegionFlagProps {
  region?: string | null
  className?: string
}

export const RegionFlag: React.FC<RegionFlagProps> = ({
  region,
  className = '',
}) => {
  const { t } = useTranslation()
  const normalized = normalizeRegionCode(region)
  const fileCode = /^[A-Z]{2}$/.test(normalized) ? normalized : 'UN'
  const src = `/assets/flags/${fileCode}.svg`

  return (
    <img
      src={src}
      alt={t('common.region_flag_alt', { name: fileCode })}
      loading="lazy"
      onError={(event) => {
        const img = event.currentTarget
        if (img.dataset.fallback === '1') return
        img.dataset.fallback = '1'
        img.src = '/assets/flags/UN.svg'
      }}
      className={`inline-block h-[12px] w-[16px] shrink-0 rounded-[2px] border border-[var(--border)] object-cover ${className}`}
    />
  )
}

interface OsIconProps {
  os?: string | null
  size?: number
  className?: string
}

export const OsIcon: React.FC<OsIconProps> = ({
  os,
  size = 16,
  className = '',
}) => {
  const rawOs = os || ''
  const src = getOSImage(rawOs)
  const label = getOSName(rawOs)

  return (
    <img
      src={src}
      alt={label}
      title={rawOs || label}
      width={size}
      height={size}
      loading="lazy"
      onError={(event) => {
        const img = event.currentTarget
        if (img.dataset.fallback === '1') return
        img.dataset.fallback = '1'
        img.src = '/assets/logo/linux.svg'
      }}
      className={`inline-block shrink-0 object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
