interface SectionTitleProps {
  title: string
  className?: string
  gradient?: boolean
}

export function SectionTitle({ title, className = '', gradient = true }: SectionTitleProps) {
  return (
    <div className="relative mb-6">
      <div className="absolute -left-4 top-0 w-1 h-16 bg-gradient-to-b from-primary to-destructive rounded-full"></div>
      <h2 className={`text-4xl lg:text-5xl font-bold mb-4 ${className}`}>
        {gradient ? (
          <span className="bg-gradient-to-r from-primary via-yellow-500 to-destructive bg-clip-text text-transparent">
            {title}
          </span>
        ) : (
          <span className="text-foreground">{title}</span>
        )}
      </h2>
      <div className="w-24 h-1 bg-gradient-to-r from-primary to-destructive rounded-full"></div>
    </div>
  )
}