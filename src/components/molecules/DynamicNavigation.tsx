import { Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { NavigationConfig } from "../../types/school.types";
import { LanguageSwitcher } from "../atoms/LanguageSwitcher";
import logo from "../../assets/logo.png";

interface DynamicNavigationProps {
  navigation: NavigationConfig;
  currentSlug?: string;
}

export function DynamicNavigation({
  navigation,
  currentSlug = "",
}: DynamicNavigationProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { t } = useTranslation();
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  // Carousel images - you can replace these with actual school images
  const carouselImages = [
    "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1920&h=1080&fit=crop&q=80",
    "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=1920&h=1080&fit=crop&q=80",
    "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=1920&h=1080&fit=crop&q=80",
    "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=1920&h=1080&fit=crop&q=80",
    "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=1920&h=1080&fit=crop&q=80",
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % carouselImages.length);
    }, 5000); // Change slide every 5 seconds

    return () => clearInterval(interval);
  }, [carouselImages.length]);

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

  // Debug logging
  console.log("Navigation items:", navigationItems);
  console.log("Navigation config:", navigation);

  return (
    <div className="relative overflow-hidden">
      {/* Image Carousel Background */}
      <div className="absolute inset-0">
        {/* Carousel Images */}
        {carouselImages.map((image, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              index === currentSlide ? "opacity-100" : "opacity-0"
            }`}
          >
            <img
              src={image}
              alt={`School image ${index + 1}`}
              className="w-full h-full object-cover"
            />
          </div>
        ))}

        {/* Gradient Overlay for better text contrast */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black/70"></div>

        {/* Additional color overlay with theme colors */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-transparent to-destructive/15"></div>
      </div>

      {/* Content */}
      <div className="relative z-10">
        {/* CBSE Registration Ribbon */}
        {/* <div className="bg-gradient-to-r from-primary/90 to-destructive/90 text-white py-2 px-4 text-center text-sm font-medium border-b border-white/10">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
            <span className="font-semibold">{t("school.affiliatedTo")}</span>
            <span className="hidden sm:inline text-white/70">•</span>
            <span>{t("school.affiliationNo")}: 3330106</span>
            <span className="hidden sm:inline text-white/70">•</span>
            <span>{t("school.schoolCode")}: 15244</span>
          </div>
        </div> */}
        {/* School Detail */}
        <div className="w-full bg-gradient-to-r from-yellow-100 via-yellow-50 to-yellow-100 py-4 px-6 shadow-lg">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            {/* Left Logo */}
            <div className="flex-shrink-0">
              <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-white shadow-lg">
                <img
                  src="https://picsum.photos/200"
                  alt="St. Vincent Pallotti School Logo"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Center Content */}
            <div className="flex-1 text-center mx-8">
              <h1 className="text-4xl md:text-5xl font-bold mb-2">
                <span className="text-blue-900">
                  St. Vincent Pallotti School
                </span>
              </h1>
              <p className="text-blue-800 text-lg font-semibold">
                Korba (Chhattisgarh), Affiliated to CBSE, New Delhi (No.
                3330106), School Code: 15244
              </p>
            </div>

            {/* Right Portrait */}
            <div className="flex-shrink-0">
              <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-white shadow-lg">
                <img
                  src="https://picsum.photos/seed/picsum/200/300"
                  alt="St. Vincent Pallotti Portrait"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex items-center justify-between px-4 lg:px-10 py-4 bg-black/30 border-b border-white/10">
          {/* Logo - Always visible */}
          <Link
            to="/"
            className="flex items-center gap-2 lg:gap-3 group flex-shrink-0"
          >
            <img
              src={logo}
              alt={navigation.brand.name}
              className="w-10 h-10 lg:w-12 lg:h-12 object-contain group-hover:scale-110 transition-transform duration-300"
            />
            {/* <span className="text-base lg:text-lg font-bold bg-gradient-to-r from-primary via-yellow-300 to-destructive bg-clip-text text-transparent hidden sm:block">
              {navigation.brand.name}
            </span> */}
          </Link>

          {/* Desktop Navigation - Hidden on mobile */}
          <div className="hidden lg:flex flex-1 justify-center">
            <div className="flex items-center gap-8 bg-white/5 rounded-full px-6 py-2 border border-white/10">
              {navigationItems
                .map((item) => {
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
                        className="text-white/90 text-sm font-medium leading-normal hover:text-white transition-colors relative group"
                      >
                        {item.title}
                        <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-[#f8b944] transition-all duration-300 group-hover:w-full"></span>
                      </a>
                    );
                  }

                  return (
                    <Link
                      key={item.id}
                      to={item.href}
                      className={`text-sm font-medium leading-normal transition-colors relative group ${
                        isActive
                          ? "text-primary"
                          : "text-white/90 hover:text-white"
                      }`}
                    >
                      {item.title}
                      <span
                        className={`absolute -bottom-1 left-0 h-0.5 bg-primary transition-all duration-300 ${
                          isActive ? "w-full" : "w-0 group-hover:w-full"
                        }`}
                      ></span>
                    </Link>
                  );
                })
                .filter(Boolean)}
            </div>
          </div>

          {/* Desktop Action Buttons - Hidden on mobile */}
          <div className="hidden lg:flex items-center gap-3">
            <LanguageSwitcher />

            <button className="relative flex items-center gap-2 px-6 py-2.5 rounded-full overflow-hidden group">
              {/* Gradient background */}
              <div className="absolute inset-0 bg-gradient-to-r from-primary via-yellow-400 to-destructive transition-all duration-300 group-hover:scale-110"></div>

              {/* White overlay for hover effect */}
              <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>

              {/* Content */}
              <div className="relative flex items-center gap-2">
                <svg
                  className="w-4 h-4 text-black"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
                  />
                </svg>
                <span className="text-black font-semibold text-sm">
                  {t("common.studentLogin")}
                </span>
              </div>
            </button>

            <button className="px-4 py-2.5 rounded-full border-2 border-white/30 text-white font-semibold text-sm hover:bg-white/10 hover:border-white/50 transition-all duration-300">
              {t("common.staffPortal")}
            </button>
          </div>

          {/* Mobile Menu Button & Language Switcher */}
          <div className="flex lg:hidden items-center gap-2">
            <div className="scale-75">
              <LanguageSwitcher />
            </div>

            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-lg bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-colors duration-200"
              aria-label="Toggle mobile menu"
            >
              <svg
                className={`w-6 h-6 transition-transform duration-300 ${isMobileMenuOpen ? "rotate-90" : ""}`}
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
        </nav>

        {/* Mobile Menu - Slide down when open */}
        <div
          ref={mobileMenuRef}
          className={`lg:hidden overflow-hidden transition-all duration-300 ease-in-out ${
            isMobileMenuOpen ? "max-h-screen opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="bg-black/40 backdrop-blur-sm border-b border-white/10 px-4 py-6">
            {/* Mobile Navigation Links */}
            <div className="space-y-4 mb-6">
              {navigationItems
                .map((item) => {
                  if (!item.href) return null;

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
                        className="block py-3 px-4 text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors relative group"
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        {item.title}
                      </a>
                    );
                  }

                  return (
                    <Link
                      key={item.id}
                      to={item.href}
                      className={`block py-3 px-4 rounded-lg transition-colors relative ${
                        isActive
                          ? "text-primary bg-primary/10"
                          : "text-white/90 hover:text-white hover:bg-white/10"
                      }`}
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {item.title}
                    </Link>
                  );
                })
                .filter(Boolean)}
            </div>

            {/* Mobile Action Buttons */}
            <div className="space-y-3 pt-6 border-t border-white/10">
              <button className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-primary via-yellow-400 to-destructive text-black font-semibold rounded-lg hover:shadow-lg transition-all duration-300">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
                  />
                </svg>
                {t("common.studentLogin")}
              </button>

              <button className="w-full px-4 py-3 border-2 border-white/30 text-white font-semibold rounded-lg hover:bg-white/10 hover:border-white/50 transition-all duration-300">
                {t("common.staffPortal")}
              </button>
            </div>
          </div>
        </div>

        {/* School Name Block - Fully Responsive */}
        <div className="text-center py-16 sm:py-24 md:py-32 lg:py-40 px-4 sm:px-6 md:px-8 lg:px-10 relative">
          <div className="max-w-5xl mx-auto relative z-10">
            {/* Animated entrance */}
            <div className="animate-fade-in-down">
              <h1 className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl xl:text-8xl font-bold mb-4 sm:mb-6 tracking-tight leading-tight">
                <span className="block bg-gradient-to-r from-primary via-yellow-300 to-destructive bg-clip-text text-transparent drop-shadow-2xl">
                  {navigation.brand.name}
                </span>
              </h1>
              <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl font-semibold text-white/95 mb-6 sm:mb-8 drop-shadow-lg">
                Senior Secondary School
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 text-white/90 text-sm sm:text-base md:text-lg mb-8 sm:mb-12">
              <span className="flex items-center gap-2 bg-white/10 px-3 sm:px-4 py-2 rounded-full text-center">
                <svg
                  className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="whitespace-nowrap">
                  Podibahar, Korba, Chhattisgarh
                </span>
              </span>
              <span className="hidden sm:inline text-white/50">•</span>
              <span className="flex items-center gap-2 bg-white/10 px-3 sm:px-4 py-2 rounded-full text-center">
                <svg
                  className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="whitespace-nowrap">
                  Excellence in Education Since 2007
                </span>
              </span>
            </div>

            {/* Call to Action Buttons - Responsive */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center items-center mb-6 sm:mb-8">
              <button className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 bg-primary text-black font-bold rounded-lg hover:bg-primary/90 transition-colors duration-300 text-base sm:text-lg">
                {t("common.virtualTour")}
              </button>
              <button className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 bg-white/10 text-white font-bold rounded-lg hover:bg-white/20 transition-colors duration-300 border-2 border-white/30 text-base sm:text-lg">
                {t("common.applyNow")}
              </button>
            </div>

            {/* Scroll Indicator */}
            <div className="animate-bounce mt-8">
              <svg
                className="w-6 h-6 mx-auto text-white/60"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 14l-7 7m0 0l-7-7m7 7V3"
                />
              </svg>
            </div>
          </div>

          {/* Carousel Controls */}
          <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2">
            <div className="flex space-x-2">
              {carouselImages.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${
                    index === currentSlide
                      ? "bg-primary scale-125"
                      : "bg-white/40 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Navigation Arrows */}
          <button
            onClick={() =>
              setCurrentSlide(
                (prev) =>
                  (prev - 1 + carouselImages.length) % carouselImages.length
              )
            }
            className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white p-2 rounded-full transition-all duration-300"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>

          <button
            onClick={() =>
              setCurrentSlide((prev) => (prev + 1) % carouselImages.length)
            }
            className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white p-2 rounded-full transition-all duration-300"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
