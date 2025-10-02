import { Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { NavigationConfig } from "../../types/school.types";
import { ChevronDown } from "lucide-react";

interface SchoolMenuProps {
  navigation: NavigationConfig;
  currentSlug?: string;
}

export function EnhancedSchoolMenu({ navigation, currentSlug = "" }: SchoolMenuProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target as Node)
      ) {
        setIsMobileMenuOpen(false);
        setOpenDropdown(null);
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
    setOpenDropdown(null);
  }, [currentSlug]);

  // Filter menu items that should show in navigation
  const navigationItems = navigation.menu
    .filter((item) => item.showInNavigation)
    .sort((a, b) => a.order - b.order);

  // Debug: Log navigation items
  useEffect(() => {
    console.log('🔍 EnhancedSchoolMenu - Navigation Items:', navigationItems);
    navigationItems.forEach(item => {
      console.log(`📌 Menu Item: "${item.title}"`, {
        id: item.id,
        type: item.type,
        href: item.href,
        slug: item.slug,
        hasSubmenu: !!item.submenu,
        submenuCount: item.submenu?.length ?? 0
      });
    });
  }, [navigationItems]);

  const handleDropdownToggle = (itemId: string) => {
    setOpenDropdown(openDropdown === itemId ? null : itemId);
  };

  const isActiveItem = (href: string) => {
    // Handle home page
    if (href === "/" && currentSlug === "") {
      return true
    }

    // Handle direct path matching (including nested paths)
    if (currentSlug === href) {
      return true
    }

    // For backward compatibility with old slug format
    const itemSlug = href === "/" ? "" : href.replace("/", "");
    const normalizedCurrentSlug = currentSlug.startsWith("/") ? currentSlug.replace("/", "") : currentSlug;

    return normalizedCurrentSlug === itemSlug;
  };

  return (
    <nav className="w-full bg-primary shadow-lg">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">
        <div className="flex items-center justify-center h-16">
          {/* Desktop Navigation - Hidden on mobile */}
          <div className="hidden lg:flex flex-1 justify-center">
            <div className="flex items-center gap-8">
              {navigationItems.map((item) => {
                // Debug: Log each item being rendered
                console.log(`🎨 Rendering menu item: "${item.title}"`, {
                  href: item.href,
                  type: item.type,
                  hasSubmenu: !!item.submenu
                });

                // Safety check for href
                if (!item.href) {
                  console.warn(`⚠️ Menu item "${item.title}" has no href, skipping`);
                  return null;
                }

                const isActive = isActiveItem(item.href);

                // Handle dropdown items
                if (item.type === 'dropdown' && item.submenu) {
                  return (
                    <div key={item.id} className="relative group">
                      <button
                        className={`flex items-center gap-1 font-medium leading-normal transition-colors relative px-3 py-2 whitespace-nowrap ${
                          isActive
                            ? "text-white"
                            : "text-white/90 hover:text-white"
                        }`}
                        style={{ fontSize: '1rem' }}
                        onMouseEnter={() => setOpenDropdown(item.id)}
                        onMouseLeave={() => setOpenDropdown(null)}
                      >
                        {item.title}
                        <ChevronDown size={16} className="transition-transform group-hover:rotate-180" />
                        <span
                          className={`absolute -bottom-1 left-0 h-0.5 bg-white transition-all duration-300 ${
                            isActive ? "w-full" : "w-0 group-hover:w-full"
                          }`}
                        ></span>
                      </button>

                      {/* Dropdown Menu */}
                      {openDropdown === item.id && (
                        <div
                          className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-200 py-2 min-w-48 z-50"
                          onMouseEnter={() => setOpenDropdown(item.id)}
                          onMouseLeave={() => setOpenDropdown(null)}
                        >
                          {item.submenu?.map((subItem) => (
                            <Link
                              key={subItem.id}
                              to={subItem.href ?? '/'}
                              className="block px-4 py-2 text-gray-700 hover:bg-primary hover:text-white transition-colors whitespace-nowrap"
                              style={{ fontSize: '0.9rem' }}
                            >
                              {subItem.title}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                // Handle external links
                if (item.isExternal && item.externalUrl) {
                  return (
                    <a
                      key={item.id}
                      href={item.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white/90 font-medium leading-normal hover:text-white transition-colors relative group px-3 py-2 whitespace-nowrap"
                      style={{ fontSize: '1rem' }}
                    >
                      {item.title}
                      <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-white transition-all duration-300 group-hover:w-full"></span>
                    </a>
                  );
                }

                // Handle regular menu items
                console.log(`🔗 Creating Link for "${item.title}" to: ${item.href ?? '/'}`);
                return (
                  <Link
                    key={item.id}
                    to={item.href ?? '/'}
                    className={`font-medium leading-normal transition-colors relative group px-3 py-2 whitespace-nowrap ${
                      isActive
                        ? "text-white"
                        : "text-white/90 hover:text-white"
                    }`}
                    style={{ fontSize: '1rem' }}
                    onClick={() => console.log(`👆 Clicked menu item: "${item.title}" -> ${item.href}`)}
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

                const isActive = isActiveItem(item.href);

                // Handle dropdown items in mobile
                if (item.type === 'dropdown' && item.submenu) {
                  return (
                    <div key={item.id} className="space-y-1">
                      <button
                        onClick={() => handleDropdownToggle(item.id)}
                        className="w-full flex items-center justify-between px-4 py-3 text-white/90 hover:text-white hover:bg-white/10 transition-colors rounded-lg font-medium whitespace-nowrap"
                        style={{ fontSize: '1rem' }}
                      >
                        {item.title}
                        <ChevronDown
                          size={16}
                          className={`transition-transform ${
                            openDropdown === item.id ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {openDropdown === item.id && (
                        <div className="ml-4 space-y-1">
                          {item.submenu?.map((subItem) => (
                            <Link
                              key={subItem.id}
                              to={subItem.href ?? '/'}
                              className="block px-4 py-2 text-white/80 hover:text-white hover:bg-white/10 transition-colors rounded-lg whitespace-nowrap"
                              style={{ fontSize: '0.9rem' }}
                            >
                              {subItem.title}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                // Handle external links in mobile
                if (item.isExternal && item.externalUrl) {
                  return (
                    <a
                      key={item.id}
                      href={item.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block px-4 py-3 text-white/90 hover:text-white hover:bg-white/10 transition-colors rounded-lg font-medium whitespace-nowrap"
                      style={{ fontSize: '1rem' }}
                    >
                      {item.title}
                    </a>
                  );
                }

                // Handle regular menu items in mobile
                return (
                  <Link
                    key={item.id}
                    to={item.href ?? '/'}
                    className={`block px-4 py-3 transition-colors rounded-lg font-medium whitespace-nowrap ${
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