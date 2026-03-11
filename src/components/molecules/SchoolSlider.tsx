import { useState, useEffect } from "react";
import { sliderApi, Slider } from "../../services/api/sliderApi";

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

export function SchoolSlider({
  slides: propSlides,
  autoPlayInterval = 5000,
  showDots = true,
  showArrows = true,
  height = "h-[350px] md:h-[490px]"
}: SchoolSliderProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [apiSlides, setApiSlides] = useState<SlideData[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch sliders from API
  useEffect(() => {
    const fetchSliders = async () => {
      try {
        const data = await sliderApi.getSliders();
        // Transform API data to SlideData format
        const transformedSlides: SlideData[] = data
          .filter((s: Slider) => s.is_active)
          .sort((a: Slider, b: Slider) => a.display_order - b.display_order)
          .map((slider: Slider) => ({
            id: slider.id,
            imageUrl: slider.image,
            title: slider.title,
            subtitle: slider.subtitle,
            description: slider.description,
            ctaText: slider.cta_text,
            ctaLink: slider.cta_link
          }));
        setApiSlides(transformedSlides);
      } catch (error) {
        console.error("Error fetching sliders:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSliders();
  }, []);

  // Use prop slides if provided, otherwise use API slides
  const slides = propSlides && propSlides.length > 0 ? propSlides : apiSlides;

  // Auto-play functionality
  useEffect(() => {
    if (slides.length === 0) return;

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

  // Show loading placeholder while fetching
  if (loading && (!propSlides || propSlides.length === 0)) {
    return (
      <div className={`relative overflow-hidden ${height} bg-gradient-to-r from-primary/10 to-primary/5`}>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
              <svg className="w-8 h-8 text-primary animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
            </div>
            <p className="text-muted-foreground text-sm">Loading slides...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show empty state if no slides
  if (slides.length === 0) {
    return (
      <div className={`relative overflow-hidden ${height} bg-gradient-to-r from-primary/10 to-primary/5`}>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground">No slides available</p>
          </div>
        </div>
      </div>
    );
  }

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
            {/* Content at Bottom Center */}
            {slide.title && (
              <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6 flex justify-center">
                <div className="bg-black/70 px-4 py-2 md:px-6 md:py-3 rounded-lg">
                  <h2 className="text-lg md:text-2xl lg:text-3xl font-bold text-white text-center">
                    {slide.title}
                  </h2>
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