import logo from '../../assets/logo.png';
import { LoginButton } from '../atoms/LoginButton';

interface SchoolHeaderProps {
  schoolName?: string;
  logoUrl?: string;
  logoAlt?: string;
  affiliationInfo?: string;
}

export function SchoolHeader({
  schoolName = "St. Vincent Pallotti School",
  logoUrl = logo,
  logoAlt = "St. Vincent Pallotti School Logo",
  affiliationInfo = "Korba (Chhattisgarh), Affiliated to CBSE, New Delhi (No. 3330106), School Code: 15244"
}: SchoolHeaderProps) {
  return (
    <div className="w-full bg-primary py-4 px-6 shadow-lg border-b border-white/30">
      <div className="max-w-7xl mx-auto flex items-center justify-between relative">
        {/* Left Logo */}
        <div className="flex-shrink-0">
          <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-white/20 shadow-lg bg-white flex items-center justify-center">
            <img
              src={logoUrl}
              alt={logoAlt}
              className="w-16 h-16 object-contain"
            />
          </div>
        </div>

        {/* Center Content */}
        <div className="flex-1 text-center mx-8">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-2">
            <span className="text-white">
              {schoolName}
            </span>
          </h1>
          <p className="text-white/90 text-sm md:text-lg font-semibold">
            {affiliationInfo}
          </p>
        </div>

        {/* Right Logo */}
        <div className="flex-shrink-0 flex items-center gap-4">
          {/* Login Button */}
          <LoginButton />

          {/* Logo */}
          <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-white/20 shadow-lg bg-white flex items-center justify-center">
            <img
              src={logoUrl}
              alt={logoAlt}
              className="w-16 h-16 object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  );
}