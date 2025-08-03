import { Link } from '@tanstack/react-router'
import logo from '../../assets/logo.png'

interface SimpleNavigationProps {
  currentSlug?: string
}

export function SimpleNavigation({ currentSlug = '' }: SimpleNavigationProps) {
  // Simple hardcoded navigation menu
  const menuItems = [
    { id: "home", title: "Home", href: "/", order: 1 },
    { id: "about", title: "About", href: "/about", order: 2 },
    { id: "academics", title: "Academics", href: "/academics", order: 3 },
    { id: "admissions", title: "Admissions", href: "/admissions", order: 4 },
    { id: "activities", title: "Activities", href: "/activities", order: 5 },
    { id: "gallery", title: "Gallery", href: "/gallery", order: 6 },
    { id: "contact", title: "Contact", href: "/contact", order: 7 }
  ]

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200">
      <div className="max-w-screen-2xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Brand */}
          <Link to="/" className="flex items-center gap-3">
            <img src={logo} alt="School Logo" className="w-10 h-10" />
            <div>
              <h1 className="text-xl font-bold">
                <span className="bg-gradient-to-r from-primary via-yellow-500 to-destructive bg-clip-text text-transparent">
                  St. Vincent Pallotti Korba
                </span>
              </h1>
            </div>
          </Link>

          {/* Navigation Menu */}
          <nav className="hidden md:flex items-center space-x-8">
            {menuItems.map((item) => (
              <Link
                key={item.id}
                to={item.href}
                className={`text-sm font-medium transition-colors duration-300 hover:text-primary ${
                  currentSlug === item.id ? 'text-primary' : 'text-gray-700'
                }`}
              >
                {item.title}
              </Link>
            ))}
          </nav>

          {/* Mobile Menu Button */}
          <button className="md:hidden p-2 text-gray-700 hover:text-primary transition-colors duration-300">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  )
}