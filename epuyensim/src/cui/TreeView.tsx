import { useState, type ReactNode } from 'react'

// Tree node props - expandable CUI folder used for budget lines and layers.
type TreeViewProps = {
  title: string
  defaultOpen?: boolean
  isFile?: boolean
  isLast?: boolean
  children?: ReactNode
}

// Tree view node - DOS directory listing with expand/collapse.
export function TreeView({ title, defaultOpen = false, isFile = false, isLast = false, children }: TreeViewProps) {
  const [open, setOpen] = useState(defaultOpen)
  const branch = isLast ? '└───' : '├───'
  const icon = isFile ? ' ' : open ? '╦ ' : '╤ '

  return (
    <div className="cui-tree">
      <button
        type="button"
        className="cui-tree-item"
        onClick={() => {
          if (!isFile) setOpen((v) => !v)
        }}
      >
        {branch}
        {icon}
        {title}
      </button>
      {open && children ? <div className="cui-tree-children">{children}</div> : null}
    </div>
  )
}
