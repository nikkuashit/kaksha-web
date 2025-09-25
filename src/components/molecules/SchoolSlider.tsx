import { useState, useEffect } from "react";

interface SlideData {
  id: string;
  imageUrl: string;
  title?: string;
  subtitle?: string;
  description?: string;
  ctaText?: string;
  ctaLink?: string;
}

interface SchoolSliderProps {
  slides?: SlideData[];
  autoPlayInterval?: number;
  showDots?: boolean;
  showArrows?: boolean;
  height?: string;
}

const defaultSlides: SlideData[] = [
  {
    id: "1",
    imageUrl: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1920&h=1080&fit=crop&q=80",
    title: "Welcome to St. Vincent Pallotti School",
    subtitle: "Excellence in Education",
    description: "Nurturing young minds for a brighter future"
  },
  {
    id: "2",
    imageUrl: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=1920&h=1080&fit=crop&q=80",
    title: "State-of-the-Art Facilities",
    subtitle: "Modern Learning Environment",
    description: "Equipped with the latest technology and resources"
  },
  {
    id: "3",
    imageUrl: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=1920&h=1080&fit=crop&q=80",
    title: "Holistic Development",
    subtitle: "Beyond Academics",
    description: "Sports, arts, and character building programs"
  },
  {
    id: "4",
    imageUrl: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=1920&h=1080&fit=crop&q=80",
    title: "Experienced Faculty",
    subtitle: "Dedicated Teachers",
    description: "Committed to student success and development"
  },
  {
    id: "5",
    imageUrl: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=1920&h=1080&fit=crop&q=80",
    title: "CBSE Affiliated",
    subtitle: "Quality Education",
    description: "Following national curriculum standards"
  }
];

export function SchoolSlider({
  slides = defaultSlides,
  autoPlayInterval = 5000,
  showDots = true,
  showArrows = true,
  height = "h-96 md:h-[500px]"
}: SchoolSliderProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  // Auto-play functionality
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, autoPlayInterval);

    return () => clearInterval(interval);
  }, [slides.length, autoPlayInterval]);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const goToPrevious = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goToNext = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  return (
    <div className={`relative overflow-hidden ${height}`}>
      {/* Slides */}
      <div className="relative w-full h-full">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              index === currentSlide ? "opacity-100" : "opacity-0"
            }`}
          >
            {/* Background Image */}
            <img
              src={slide.imageUrl}
              alt={slide.title || `Slide ${index + 1}`}
              className="w-full h-full object-cover"
            />

            {/* Overlay for better text contrast */}
            <div className="absolute inset-0 bg-black/40"></div>

            {/* Content */}
            {(slide.title || slide.subtitle || slide.description) && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center text-white px-6 max-w-4xl">
                  {slide.subtitle && (
                    <p className="text-lg md:text-xl font-medium mb-2 text-white/90">
                      {slide.subtitle}
                    </p>
                  )}
                  {slide.title && (
                    <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold mb-4">
                      {slide.title}
                    </h2>
                  )}
                  {slide.description && (
                    <p className="text-lg md:text-xl mb-6 text-white/90 max-w-2xl mx-auto">
                      {slide.description}
                    </p>
                  )}
                  {slide.ctaText && slide.ctaLink && (
                    <a
                      href={slide.ctaLink}
                      className="inline-block bg-primary text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary/90 transition-colors"
                    >
                      {slide.ctaText}
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Navigation Arrows */}
      {showArrows && slides.length > 1 && (
        <>
          <button
            onClick={goToPrevious}
            className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black/50 text-white p-2 rounded-full hover:bg-black/70 transition-colors"
            aria-label="Previous slide"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={goToNext}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black/50 text-white p-2 rounded-full hover:bg-black/70 transition-colors"
            aria-label="Next slide"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      {/* Dots Indicator */}
      {showDots && slides.length > 1 && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`w-3 h-3 rounded-full transition-colors ${
                index === currentSlide
                  ? "bg-white"
                  : "bg-white/50 hover:bg-white/70"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}