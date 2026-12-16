/**
 * ActionButtons - Reusable button components for common actions
 * Provides consistent button styling across the application
 */

import { LucideIcon, RefreshCw, Plus, Edit, Trash2, Eye, Send, Download, Upload } from 'lucide-react'
import { cn } from '../../lib/utils'
import { ButtonHTMLAttributes, forwardRef } from 'react'

// Base Button Component
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  icon?: LucideIcon
  iconPosition?: 'left' | 'right'
  isLoading?: boolean
  loadingText?: string
}

const variantClasses = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
  outline: 'border border-border hover:bg-muted',
  ghost: 'hover:bg-muted',
  danger: 'bg-destructive text-white hover:bg-destructive/90',
}

const sizeClasses = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      icon: Icon,
      iconPosition = 'left',
      isLoading = false,
      loadingText,
      children,
      className,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {isLoading ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" />
            {loadingText || children}
          </>
        ) : (
          <>
            {Icon && iconPosition === 'left' && <Icon className="w-4 h-4" />}
            {children}
            {Icon && iconPosition === 'right' && <Icon className="w-4 h-4" />}
          </>
        )}
      </button>
    )
  }
)
Button.displayName = 'Button'

// Icon Button Component
export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon
  variant?: 'ghost' | 'outline' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  tooltip?: string
}

const iconVariantClasses = {
  ghost: 'hover:bg-muted',
  outline: 'border border-border hover:bg-muted',
  danger: 'hover:bg-destructive/10 text-destructive',
}

const iconSizeClasses = {
  sm: 'p-1',
  md: 'p-1.5',
  lg: 'p-2',
}

const iconSizes = {
  sm: 'w-3.5 h-3.5',
  md: 'w-4 h-4',
  lg: 'w-5 h-5',
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ icon: Icon, variant = 'ghost', size = 'md', tooltip, className, ...props }, ref) => {
    return (
      <button
        ref={ref}
        title={tooltip}
        className={cn(
          'rounded-lg transition-colors',
          iconVariantClasses[variant],
          iconSizeClasses[size],
          className
        )}
        {...props}
      >
        <Icon className={cn('text-muted-foreground', iconSizes[size])} />
      </button>
    )
  }
)
IconButton.displayName = 'IconButton'

// Pre-configured Action Buttons
export interface ActionButtonProps extends Omit<IconButtonProps, 'icon'> {}

export const RefreshButton = forwardRef<HTMLButtonElement, ActionButtonProps & { isLoading?: boolean }>(
  ({ isLoading, className, ...props }, ref) => (
    <IconButton
      ref={ref}
      icon={RefreshCw}
      tooltip="Refresh"
      className={cn(isLoading && '[&>svg]:animate-spin', className)}
      {...props}
    />
  )
)
RefreshButton.displayName = 'RefreshButton'

export const AddButton = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children = 'Add', ...props }, ref) => (
    <Button ref={ref} icon={Plus} {...props}>
      {children}
    </Button>
  )
)
AddButton.displayName = 'AddButton'

export const EditButton = forwardRef<HTMLButtonElement, ActionButtonProps>(
  (props, ref) => <IconButton ref={ref} icon={Edit} tooltip="Edit" {...props} />
)
EditButton.displayName = 'EditButton'

export const DeleteButton = forwardRef<HTMLButtonElement, ActionButtonProps>(
  (props, ref) => <IconButton ref={ref} icon={Trash2} tooltip="Delete" variant="danger" {...props} />
)
DeleteButton.displayName = 'DeleteButton'

export const ViewButton = forwardRef<HTMLButtonElement, ActionButtonProps>(
  (props, ref) => <IconButton ref={ref} icon={Eye} tooltip="View" {...props} />
)
ViewButton.displayName = 'ViewButton'

export const SubmitButton = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children = 'Submit', ...props }, ref) => (
    <Button ref={ref} icon={Send} {...props}>
      {children}
    </Button>
  )
)
SubmitButton.displayName = 'SubmitButton'

export const DownloadButton = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children = 'Download', variant = 'outline', ...props }, ref) => (
    <Button ref={ref} icon={Download} variant={variant} {...props}>
      {children}
    </Button>
  )
)
DownloadButton.displayName = 'DownloadButton'

export const UploadButton = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children = 'Upload', variant = 'outline', ...props }, ref) => (
    <Button ref={ref} icon={Upload} variant={variant} {...props}>
      {children}
    </Button>
  )
)
UploadButton.displayName = 'UploadButton'
