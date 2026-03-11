import {
  Edit,
  Trash2,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronDown,
  GripVertical,
  ExternalLink,
  FileText,
} from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { NavigationMenuItem } from '../../services/api/navigationMenuService'

interface SortableMenuItemProps {
  item: NavigationMenuItem
  isExpanded: boolean
  onToggleExpand: (id: string) => void
  onEdit: (menu: NavigationMenuItem) => void
  onDelete: (id: string) => void
  onToggleActive: (id: string, isActive: boolean) => void
}

export function SortableMenuItem({
  item,
  isExpanded,
  onToggleExpand,
  onEdit,
  onDelete,
  onToggleActive,
}: SortableMenuItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div ref={setNodeRef} style={style}>
      <div
        className={`flex items-center gap-3 p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors ${
          !item.is_active ? 'opacity-60 bg-muted/30' : 'bg-white'
        }`}
      >
        <button
          className="cursor-grab active:cursor-grabbing hover:bg-muted rounded p-1"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </button>

        <button
          onClick={() => item.children && onToggleExpand(item.id)}
          className="p-1 hover:bg-muted rounded"
          disabled={!item.children || item.children.length === 0}
        >
          {item.children && item.children.length > 0 ? (
            isExpanded ? (
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            )
          ) : (
            <div className="w-4 h-4" />
          )}
        </button>

        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
          item.is_external ? 'bg-purple-100' : 'bg-blue-100'
        }`}>
          {item.is_external ? (
            <ExternalLink className="w-4 h-4 text-purple-600" />
          ) : (
            <FileText className="w-4 h-4 text-blue-600" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">{item.title}</span>
            {item.is_external && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-100 text-purple-800 text-xs rounded-full">
                External
              </span>
            )}
            {item.children && item.children.length > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded-full">
                {item.children.length} sub-page{item.children.length > 1 ? 's' : ''}
              </span>
            )}
            {!item.is_active && (
              <span className="inline-flex items-center px-2 py-0.5 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                Hidden
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-0.5 truncate">
            {item.is_external ? item.external_url : item.href}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onToggleActive(item.id, item.is_active)}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            title={item.is_active ? 'Hide from navigation' : 'Show in navigation'}
          >
            {item.is_active ? (
              <Eye className="w-4 h-4 text-green-600" />
            ) : (
              <EyeOff className="w-4 h-4 text-muted-foreground" />
            )}
          </button>
          {!item.is_external && (
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 hover:bg-muted rounded-lg transition-colors"
              title="Preview page"
            >
              <ExternalLink className="w-4 h-4 text-muted-foreground" />
            </a>
          )}
          <button
            onClick={() => onEdit(item)}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            title="Edit"
          >
            <Edit className="w-4 h-4 text-muted-foreground" />
          </button>
          <button
            onClick={() => onDelete(item.id)}
            className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4 text-destructive" />
          </button>
        </div>
      </div>

      {item.children && item.children.length > 0 && isExpanded && (
        <div className="ml-12 mt-2 space-y-2">
          {item.children.map((child) => (
            <div key={child.id} className={`flex items-center gap-3 p-3 rounded-lg border border-border ${
              !child.is_active ? 'opacity-60 bg-muted/30' : 'bg-muted/20'
            }`}>
              <div className="w-6 h-6 rounded flex items-center justify-center bg-blue-50">
                <FileText className="w-3 h-3 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="font-medium text-foreground text-sm">{child.title}</span>
                <p className="text-xs text-muted-foreground truncate">{child.href}</p>
              </div>
              <div className="flex items-center gap-1">
                <a
                  href={child.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 hover:bg-muted rounded-lg transition-colors"
                  title="Preview"
                >
                  <ExternalLink className="w-3 h-3 text-muted-foreground" />
                </a>
                <button
                  onClick={() => onEdit(child)}
                  className="p-1.5 hover:bg-muted rounded-lg transition-colors"
                  title="Edit"
                >
                  <Edit className="w-3 h-3 text-muted-foreground" />
                </button>
                <button
                  onClick={() => onDelete(child.id)}
                  className="p-1.5 hover:bg-destructive/10 rounded-lg transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-3 h-3 text-destructive" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
