/** Saves a downloaded Blob under a file name (a hidden link click), or opens it in a new tab when asked. */
export function saveBlob(blob: Blob, filename: string, openInTab = false) {
  const url = URL.createObjectURL(blob)
  if (openInTab) {
    window.open(url, '_blank', 'noopener')
  } else {
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
