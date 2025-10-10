import { Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { NavigationConfig } from "../../types/school.types";
import { ChevronDown } from "lucide-react";

interface SchoolMenuProps {
  navigation: NavigationConfig;
  currentSlug?: string;
}

export function SchoolMenu({ navigation, currentSlug = "" }: SchoolMenuProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target as Node)
      ) {
        setIsMobileMenuOpen(false);
      }
    };

    if (isMobileMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMobileMenuOpen]);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [currentSlug]);

  // Filter menu items that should show in navigation
  const navigationItems = navigation.menu
    .filter((item) => item.showInNavigation)
    .sort((a, b) => a.order - b.order);

  return (
    <nav className="w-full bg-primary shadow-lg">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">
        <div className="flex items-center justify-center h-16">
          {/* Desktop Navigation - Hidden on mobile */}
          <div className="hidden lg:flex flex-1 justify-center">
            <div className="flex items-center gap-8">
              {navigationItems.map((item) => {
                // Safety check for href
                if (!item.href) {
                  console.warn(
                    `Navigation item "${item.title}" has no href property`
                  );
                  return null;
                }

                const itemSlug =
                  item.href === "/" ? "" : item.href.replace("/", "");
                const isActive =
                  currentSlug === itemSlug ||
                  (currentSlug === "" && item.href === "/");

                if (item.isExternal && item.externalUrl) {
                  return (
                    <a
                      key={item.id}
                      href={item.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white/90 font-medium leading-normal hover:text-white transition-colors relative group px-3 py-2" style={{ fontSize: '1rem' }}
                    >
                      {item.title}
                      <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-white transition-all duration-300 group-hover:w-full"></span>
                    </a>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    to={item.href}
                    className={`font-medium leading-normal transition-colors relative group px-3 py-2 ${
                      isActive
                        ? "text-white"
                        : "text-white/90 hover:text-white"
                    }`}
                    style={{ fontSize: '1rem' }}
                  >
                    {item.title}
                    <span
                      className={`absolute -bottom-1 left-0 h-0.5 bg-white transition-all duration-300 ${
                        isActive ? "w-full" : "w-0 group-hover:w-full"
                      }`}
                    ></span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right side - Mobile menu */}
          <div className="flex items-center gap-4">
            {/* Mobile Menu Button */}
            <button
              className="lg:hidden p-2 text-white hover:text-white/80 transition-colors"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle mobile menu"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {isMobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div
            ref={mobileMenuRef}
            className="lg:hidden absolute left-0 right-0 top-full bg-primary border-t border-white/10 shadow-xl z-50"
          >
            <div className="px-4 py-4 space-y-2">
              {navigationItems.map((item) => {
                if (!item.href) {return null;}

                const itemSlug =
                  item.href === "/" ? "" : item.href.replace("/", "");
                const isActive =
                  currentSlug === itemSlug ||
                  (currentSlug === "" && item.href === "/");

                if (item.isExternal && item.externalUrl) {
                  return (
                    <a
                      key={item.id}
                      href={item.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block px-4 py-3 text-white/90 hover:text-white hover:bg-white/10 transition-colors rounded-lg font-medium"
                      style={{ fontSize: '1rem' }}
                    >
                      {item.title}
                    </a>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    to={item.href}
                    className={`block px-4 py-3 transition-colors rounded-lg font-medium ${
                      isActive
                        ? "text-white bg-white/10"
                        : "text-white/90 hover:text-white hover:bg-white/10"
                    }`}
                    style={{ fontSize: '1rem' }}
                  >
                    {item.title}
                  </Link>
                );
              })}

            </div>
          </div>
        )}
      </div>
    </nav>
  );
}