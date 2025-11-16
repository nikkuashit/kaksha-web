import { useTranslation } from 'react-i18next'
import { useState } from 'react'

const languages = [
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'hi', name: 'हिंदी', flag: '🇮🇳' }
]

export function LanguageSwitcher() {
  const { i18n } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  
  const currentLanguage = languages.find(lang => lang.code === i18n.language) ?? languages[0]

  const handleLanguageChange = (langCode: string) => {
    void i18n.changeLanguage(langCode)
    setIsOpen(false)
    // Store language preference
    localStorage.setItem('preferredLanguage', langCode)
  }
  
  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors duration-200 text-white"
      >
        <span className="text-lg">{currentLanguage?.flag}</span>
        <span className="font-medium">{currentLanguage?.name}</span>
        <svg
          className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-40 bg-white rounded-lg shadow-lg overflow-hidden z-50">
          {languages.map(lang => (
            <button
              key={lang.code}
              onClick={() => handleLanguageChange(lang.code)}
              className={`w-full flex items-center gap-3 px-4 py-2 hover:bg-gray-100 transition-colors duration-200 ${
                lang.code === i18n.language ? 'bg-primary/10' : ''
              }`}
            >
              <span className="text-lg">{lang.flag}</span>
              <span className="font-medium text-gray-800">{lang.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}