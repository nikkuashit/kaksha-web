import { User } from 'lucide-react'
import { Link } from '@tanstack/react-router'

export function LoginButton() {
  return (
    <Link
      to="/auth"
      className="flex items-center justify-center w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 transition-colors duration-200 backdrop-blur-sm border border-white/20"
      aria-label="Login"
    >
      <User className="w-5 h-5 text-white" />
    </Link>
  )
}
