import { useState } from "react";
import { GalleryImage } from "../../types/school.types";

interface GallerySectionProps {
  images: GalleryImage[];
  categories?: string[];
}

export function GallerySection({
  images,
  categories = ["All", "Campus", "Events", "Activities"],
}: GallerySectionProps) {
  const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);
  const [activeFilter, setActiveFilter] = useState("All");
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  const filteredImages =
    activeFilter === "All"
      ? images
      : images.filter(
          (image) =>
            image.category?.toLowerCase() === activeFilter.toLowerCase()
        );

  const openModal = (image: GalleryImage) => {
    setSelectedImage(image);
    document.body.style.overflow = "hidden";
  };

  const closeModal = () => {
    setSelectedImage(null);
    document.body.style.overflow = "auto";
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMousePosition({ x, y });
  };

  const handleMouseEnter = (imageId: string) => {
    setHoveredCard(imageId);
  };

  const handleMouseLeave = () => {
    setHoveredCard(null);
    setMousePosition({ x: 0, y: 0 });
  };

  const getTransform = (
    imageId: string,
    rect = { width: 200, height: 200 }
  ) => {
    if (hoveredCard !== imageId)
      return "perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)";

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((mousePosition.y - centerY) / centerY) * -15;
    const rotateY = ((mousePosition.x - centerX) / centerX) * 15;

    return `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.05)`;
  };

  const getGlow = (imageId: string, rect = { width: 200, height: 200 }) => {
    if (hoveredCard !== imageId) return {};

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const glowX = ((mousePosition.x - centerX) / centerX) * 100;
    const glowY = ((mousePosition.y - centerY) / centerY) * 100;

    return {
      background: `radial-gradient(circle at ${50 + glowX}% ${50 + glowY}%, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.3) 40%, transparent 70%)`,
    };
  };

  return (
    <div className="space-y-8">
      {/* Section Header with decorative elements */}
      <div className="relative">
        <div className="absolute -left-4 top-0 w-1 h-16 bg-gradient-to-b from-primary to-destructive rounded-full"></div>
        <h2 className="text-4xl lg:text-5xl font-bold mb-4">
          <span className="bg-gradient-to-r from-primary via-yellow-500 to-destructive bg-clip-text text-transparent">
            School Gallery
          </span>
        </h2>
        <div className="w-24 h-1 bg-gradient-to-r from-primary to-destructive rounded-full"></div>
      </div>

      {/* Filter buttons */}
      <div className="flex gap-2 flex-wrap justify-center">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setActiveFilter(category)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
              activeFilter === category
                ? "bg-gradient-to-r from-primary to-yellow-500 text-black shadow-lg transform scale-105"
                : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-primary/30"
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Gallery Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {filteredImages.slice(0, 15).map((image) => {
          const isHovered = hoveredCard === image.id;

          return (
            <div
              key={image.id}
              className="relative cursor-pointer transition-all duration-300 ease-out perspective-1000"
              onClick={() => openModal(image)}
              onMouseMove={(e) => handleMouseMove(e)}
              onMouseEnter={() => handleMouseEnter(image.id)}
              onMouseLeave={handleMouseLeave}
              style={{
                transform: getTransform(image.id),
                transformStyle: "preserve-3d",
              }}
            >
              {/* Card Container */}
              <div className="relative aspect-square rounded-xl overflow-hidden shadow-lg">
                {/* Image */}
                <div
                  className="w-full h-full bg-center bg-cover rounded-xl relative"
                  style={{ backgroundImage: `url("${image.url}")` }}
                >
                  {/* Base gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent rounded-xl" />

                  {/* 3D Glow effect */}
                  <div
                    className="absolute inset-0 rounded-xl pointer-events-none transition-opacity duration-300"
                    style={{
                      ...getGlow(image.id),
                      opacity: isHovered ? 0.3 : 0,
                    }}
                  />

                  {/* Shimmer effect */}
                  <div
                    className="absolute inset-0 rounded-xl pointer-events-none transition-opacity duration-300"
                    style={{
                      background: isHovered
                        ? `linear-gradient(${(Math.atan2(mousePosition.y - 100, mousePosition.x - 100) * 180) / Math.PI + 90}deg, transparent 30%, rgba(255,255,255,0.2) 50%, transparent 70%)`
                        : "none",
                      opacity: isHovered ? 1 : 0,
                    }}
                  />

                  {/* Border with 3D effect */}
                  <div
                    className={`absolute inset-0 rounded-xl border-2 transition-all duration-300 ${
                      isHovered
                        ? "border-primary/50 shadow-2xl shadow-primary/20"
                        : "border-gray-200/50"
                    }`}
                  />

                  {/* Category badge */}
                  {image.category && (
                    <div
                      className={`absolute top-2 left-2 transition-opacity duration-300 ${
                        isHovered ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      <span className="px-2 py-1 bg-white/90 text-gray-700 text-xs font-bold uppercase tracking-wider rounded-full">
                        {image.category}
                      </span>
                    </div>
                  )}

                  {/* Caption overlay */}
                  {image.caption && (
                    <div
                      className={`absolute bottom-2 left-2 right-2 transition-opacity duration-300 ${
                        isHovered ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      <p className="text-white text-xs font-medium drop-shadow-lg line-clamp-2">
                        {image.caption}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* View All Button */}
      <div className="text-center pt-4">
        <button className="px-8 py-3 bg-gradient-to-r from-primary to-yellow-500 text-black font-semibold rounded-xl hover:shadow-lg transform hover:scale-105 transition-all duration-300">
          View Complete Gallery
        </button>
      </div>

      {/* Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div className="relative max-w-4xl max-h-[90vh] w-full">
            {/* Close button */}
            <button
              onClick={closeModal}
              className="absolute -top-12 right-0 w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/30 transition-colors duration-300 z-10"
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            {/* Modal content */}
            <div
              className="bg-white rounded-2xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Image */}
              <div className="relative">
                <img
                  src={selectedImage.url}
                  alt={selectedImage.caption || "Gallery image"}
                  className="w-full h-auto max-h-[70vh] object-contain"
                />

                {/* Category badge */}
                {selectedImage.category && (
                  <div className="absolute top-4 left-4">
                    <span className="px-3 py-1 bg-gradient-to-r from-primary to-yellow-500 text-black text-sm font-bold uppercase tracking-wider rounded-full">
                      {selectedImage.category}
                    </span>
                  </div>
                )}
              </div>

              {/* Caption */}
              {selectedImage.caption && (
                <div className="p-6 border-t border-gray-100">
                  <p className="text-gray-800 text-lg leading-relaxed">
                    {selectedImage.caption}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
