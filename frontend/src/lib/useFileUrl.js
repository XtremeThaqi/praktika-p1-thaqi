import { useEffect, useState } from 'react'

// A temporary address to show a chosen file before the upload ('' when no file is chosen).
export function useFileUrl(file) {
  const [url, setUrl] = useState('')

  useEffect(() => {
    if (!file) {
      setUrl('')
      return undefined
    }
    const newUrl = URL.createObjectURL(file)
    setUrl(newUrl)
    // The browser keeps the file in memory until the address is removed.
    return () => URL.revokeObjectURL(newUrl)
  }, [file])

  return url
}
