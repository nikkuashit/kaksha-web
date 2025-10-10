interface SectionTitleProps {
  title: string
  className?: string
}

export function SectionTitle({ title, className = '' }: SectionTitleProps) {
  return (
    <div className="relative mb-6">
      <div className="absolute -left-4 top-0 w-1 h-16 bg-primary rounded-full"></div>
      <h2 className={`text-4xl lg:text-5xl font-bold mb-4 ${className}`}>
        <span className="text-primary">
          {title}
        </span>
      </h2>
      <div className="w-24 h-1 bg-primary rounded-full"></div>
    </div>
  )
}