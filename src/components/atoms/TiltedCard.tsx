import { useState } from 'react'

interface TiltedCardProps {
  image: string
  caption?: string
  className?: string
}

export function TiltedCard({ image, caption, className = '' }: TiltedCardProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setMousePosition({ x, y })
  }

  const handleMouseEnter = () => {
    setIsHovered(true)
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    setMousePosition({ x: 0, y: 0 })
  }

  const getTransform = () => {
    if (!isHovered) return 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)'

    const rect = { width: 200, height: 200 }
    const centerX = rect.width / 2
    const centerY = rect.height / 2

    const rotateX = ((mousePosition.y - centerY) / centerY) * -15
    const rotateY = ((mousePosition.x - centerX) / centerX) * 15

    return `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.05)`
  }

  const getGlow = () => {
    if (!isHovered) return {}

    const rect = { width: 200, height: 200 }
    const centerX = rect.width / 2
    const centerY = rect.height / 2

    const glowX = ((mousePosition.x - centerX) / centerX) * 100
    const glowY = ((mousePosition.y - centerY) / centerY) * 100

    return {
      background: `radial-gradient(circle at ${50 + glowX}% ${50 + glowY}%, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.3) 40%, transparent 70%)`
    }
  }

  return (
    <div className={`flex flex-col gap-3 perspective-1000 ${className}`}>
      <div
        className="relative w-full aspect-square rounded-xl cursor-pointer transition-all duration-300 ease-out overflow-hidden shadow-lg"
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: getTransform(),
          transformStyle: 'preserve-3d'
        }}
      >
        <div
          className="w-full h-full bg-center bg-cover rounded-xl relative"
          style={{ backgroundImage: `url("${image}")` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent rounded-xl" />

          <div
            className="absolute inset-0 opacity-0 transition-opacity duration-300 rounded-xl pointer-events-none"
            style={{
              ...getGlow(),
              opacity: isHovered ? 0.3 : 0
            }}
          />

          <div
            className="absolute inset-0 opacity-0 transition-opacity duration-300 rounded-xl pointer-events-none"
            style={{
              background: isHovered
                ? `linear-gradient(${Math.atan2(mousePosition.y - 100, mousePosition.x - 100) * 180 / Math.PI + 90}deg, transparent 30%, rgba(255,255,255,0.2) 50%, transparent 70%)`
                : 'none',
              opacity: isHovered ? 1 : 0
            }}
          />

          <div className={`absolute inset-0 rounded-xl border-2 transition-all duration-300 ${isHovered
            ? 'border-primary/50 shadow-2xl shadow-primary/20'
            : 'border-border/20'
            }`} />
        </div>
      </div>
      {caption && (
        <p className="text-sm text-muted-foreground text-center">{caption}</p>
      )}
    </div>
  )
}