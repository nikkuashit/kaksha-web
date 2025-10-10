import { useState } from 'react'
import { Settings, X } from 'lucide-react'

export function SimpleThemeCustomizer() {
  const [isOpen, setIsOpen] = useState(false)

  console.log('SimpleThemeCustomizer rendering...', { isOpen })

  if (!isOpen) {
    return (
      <button
        onClick={() => {
          console.log('Opening theme customizer...')
          setIsOpen(true)
        }}
        className="fixed bottom-4 right-4 z-50 p-4 bg-blue-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110"
        title="Customize Theme"
      >
        <Settings size={20} />
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white border border-gray-300 rounded-lg shadow-2xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Simple Theme Customizer</h2>
          <button
            onClick={() => {
              console.log('Closing theme customizer...')
              setIsOpen(false)
            }}
            className="p-2 hover:bg-gray-100 rounded-md transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        <p className="text-gray-600">
          This is a simplified theme customizer to test if the component system is working.
        </p>
      </div>
    </div>
  )
}