import { cn, initials } from '@/lib/utils'
import { ACCENTS } from '@/lib/constants'
import type { Profile } from '@/types/models'
import type { CSSProperties } from 'react'

interface AvatarProps {
  profile?: Pick<Profile, 'displayName' | 'avatarUrl' | 'accentColor'> | null
  name?: string
  src?: string | null
  size?: number
  online?: boolean
  className?: string
  ring?: boolean
  style?: CSSProperties
}

export function Avatar({ profile, name, src, size = 36, online, className, ring, style }: AvatarProps) {
  const display = profile?.displayName ?? name ?? 'Member'
  const image = profile?.avatarUrl ?? src ?? null
  const accent = profile?.accentColor ?? '#9B87F5'
  const fontSize = Math.max(10, Math.round(size * 0.34))

  return (
    <span
      className={cn('relative inline-flex shrink-0', className)}
      style={{ width: size, height: size, ...style }}
    >
      <span
        className={cn(
          'flex h-full w-full items-center justify-center overflow-hidden rounded-full font-semibold text-white/90',
          ring && 'ring-2 ring-void',
        )}
        style={{
          fontSize,
          background: `linear-gradient(145deg, ${accent}45, ${accent}18 55%, rgba(255,255,255,0.04))`,
          border: '1px solid rgba(255,255,255,0.12)',
          letterSpacing: '0.01em',
        }}
      >
        {image ? (
          <img
            src={image}
            alt={display}
            className="h-full w-full object-cover"
            draggable={false}
            loading="lazy"
          />
        ) : (
          initials(display)
        )}
      </span>
      {online !== undefined && (
        <span
          className={cn(
            'absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-void transition-colors',
            online ? 'bg-success' : 'bg-muted',
          )}
          style={{ width: Math.max(9, size * 0.28), height: Math.max(9, size * 0.28) }}
        >
          {online && (
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-success/60" />
          )}
        </span>
      )}
    </span>
  )
}

export function AvatarStack({ profiles, size = 26 }: { profiles: Profile[]; size?: number }) {
  return (
    <div className="flex items-center">
      {profiles.slice(0, 3).map((profile, index) => (
        <Avatar
          key={profile.id}
          profile={profile}
          size={size}
          ring
          className={index === 0 ? '' : '-ml-2'}
        />
      ))}
    </div>
  )
}

export function accentStyle(accent: keyof typeof ACCENTS): CSSProperties {
  const value = ACCENTS[accent]
  return { '--accent': value.primary, '--accent-rgb': value.rgb } as CSSProperties
}
