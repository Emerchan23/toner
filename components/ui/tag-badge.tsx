"use client"

import { Badge } from "@/components/ui/badge"

interface TagBadgeProps {
  tag: string
  index?: number
}

// Cores predefinidas para as tags
const tagColors = [
  "bg-blue-100 text-blue-800 border-blue-200",
  "bg-green-100 text-green-800 border-green-200", 
  "bg-purple-100 text-purple-800 border-purple-200",
  "bg-orange-100 text-orange-800 border-orange-200",
  "bg-pink-100 text-pink-800 border-pink-200",
  "bg-indigo-100 text-indigo-800 border-indigo-200",
  "bg-teal-100 text-teal-800 border-teal-200",
  "bg-red-100 text-red-800 border-red-200",
  "bg-yellow-100 text-yellow-800 border-yellow-200",
  "bg-cyan-100 text-cyan-800 border-cyan-200"
]

export function TagBadge({ tag, index = 0 }: TagBadgeProps) {
  // Usar o índice para determinar a cor, com rotação circular
  const colorClass = tagColors[index % tagColors.length]
  
  return (
    <Badge 
      variant="outline" 
      className={`${colorClass} text-xs font-medium px-2 py-1`}
    >
      {tag.trim()}
    </Badge>
  )
}

interface TagListProps {
  tags: string | string[] | undefined
  maxDisplay?: number
}

export function TagList({ tags, maxDisplay = 5 }: TagListProps) {
  // Processar tags - pode ser string com vírgulas ou array
  const tagArray = Array.isArray(tags) 
    ? tags 
    : (typeof tags === 'string' && tags.trim()) 
      ? tags.split(',').map(t => t.trim()).filter(t => t.length > 0)
      : []

  if (tagArray.length === 0) {
    return <span className="text-muted-foreground text-sm">-</span>
  }

  const displayTags = tagArray.slice(0, maxDisplay)
  const remainingCount = tagArray.length - maxDisplay

  return (
    <div className="flex flex-wrap gap-1">
      {displayTags.map((tag, index) => (
        <TagBadge key={`${tag}-${index}`} tag={tag} index={index} />
      ))}
      {remainingCount > 0 && (
        <Badge variant="outline" className="text-xs text-muted-foreground">
          +{remainingCount}
        </Badge>
      )}
    </div>
  )
}