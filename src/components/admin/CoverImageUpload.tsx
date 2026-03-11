import { useRef } from 'react'
import { Upload, X, Image as ImageIcon } from 'lucide-react'

interface CoverImageUploadProps {
  imagePreview: string | null
  onImageChange: (file: File) => void
  onImageRemove: () => void
  disabled?: boolean
  label?: string
  helpText?: string
}

export function CoverImageUpload({
  imagePreview,
  onImageChange,
  onImageRemove,
  disabled = false,
  label = 'Cover Image',
  helpText = 'Click to upload cover image (recommended: 1200x630px)'
}: CoverImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      onImageChange(file)
    }
  }

  const handleRemove = () => {
    onImageRemove()
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-2">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4" />
          {label}
        </div>
      </label>
      <div className="border-2 border-dashed border-border rounded-lg p-4 hover:border-primary/50 transition-colors">
        {imagePreview ? (
          <div className="relative">
            <img
              src={imagePreview}
              alt="Cover preview"
              className="w-full h-48 object-cover rounded-lg"
            />
            <button
              type="button"
              onClick={handleRemove}
              disabled={disabled}
              className="absolute top-2 right-2 p-1.5 bg-destructive text-white rounded-full hover:bg-destructive/90 transition-colors disabled:opacity-50"
              title="Remove image"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <label className={`flex flex-col items-center justify-center h-40 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
              <Upload className="w-6 h-6 text-primary" />
            </div>
            <span className="text-sm font-medium text-foreground mb-1">
              Drop image here or click to upload
            </span>
            <span className="text-xs text-muted-foreground">
              {helpText}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={disabled}
              className="hidden"
            />
          </label>
        )}
      </div>
    </div>
  )
}
