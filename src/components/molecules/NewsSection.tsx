import { useState, useEffect, useMemo } from "react";
import { PageSection } from "../../types/school.types";
import { Button, SectionTitle } from "../atoms";
import { useTransition, animated } from "@react-spring/web";

interface NewsSectionProps {
  data: PageSection;
}

export function NewsSection({ data }: NewsSectionProps) {
  const [activeFilter, setActiveFilter] = useState("All");
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const items = data.content?.items || [];
  const filters = data.content?.filters || ["All", "Academics", "Events"];

  // Sort items by date (latest first) and filter
  const sortedAndFilteredItems = useMemo(() => {
    const filtered =
      activeFilter === "All"
        ? items
        : items.filter((item: any) => item.type === activeFilter.toLowerCase());

    // Sort by date (latest first)
    return filtered.sort(
      (a: any, b: any) =>
        new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [items, activeFilter]);

  // Auto-rotate cards every 3 seconds - only rotate the remaining items (after first 2)
  useEffect(() => {
    if (sortedAndFilteredItems.length <= 4 || isPaused) return;

    const remainingCount = sortedAndFilteredItems.length - 2; // Exclude first 2 static items
    console.log("Setting up rotation with", remainingCount, "remaining items");

    const interval = setInterval(() => {
      setCurrentCardIndex((prevIndex) => {
        const newIndex = prevIndex + 1 >= remainingCount ? 0 : prevIndex + 1;
        console.log(
          "Rotating from index",
          prevIndex,
          "to",
          newIndex,
          "of",
          remainingCount
        );
        return newIndex;
      });
    }, 4500);

    return () => clearInterval(interval);
  }, [sortedAndFilteredItems.length, isPaused]);

  // Reset to first position when filter changes
  useEffect(() => {
    setCurrentCardIndex(0);
  }, [activeFilter]);

  // Get all cards with circular rotation positioning
  const displayCards = useMemo(() => {
    if (sortedAndFilteredItems.length === 0) return [];

    // Create a circular rotation of all cards
    const totalCards = Math.min(sortedAndFilteredItems.length, 4); // Show max 4 cards
    const rotatedCards = [];

    for (let i = 0; i < totalCards; i++) {
      // Calculate the rotated index: move the first item to the end progressively
      const rotatedIndex =
        (i + currentCardIndex) % sortedAndFilteredItems.length;
      const item = sortedAndFilteredItems[rotatedIndex];

      rotatedCards.push({
        ...item,
        key: `${item.id}-pos-${i}`, // Key based on position, not rotation
        originalId: item.id,
        displayPosition: i,
        isLatest: rotatedIndex === 0, // Original first item (latest) in rotated position
      });
    }

    console.log(
      "Rotation step:",
      currentCardIndex,
      "Cards order:",
      rotatedCards.map((c) => c.originalId)
    );
    return rotatedCards;
  }, [sortedAndFilteredItems, currentCardIndex]);

  // React Spring transition for vertical upward card rotation
  const cardTransitions = useTransition(displayCards, {
    from: { opacity: 0, transform: "translate3d(0,100%,0) scale(0.95)" },
    enter: { opacity: 1, transform: "translate3d(0,0,0) scale(1)" },
    leave: { opacity: 0, transform: "translate3d(0,-100%,0) scale(0.95)" },
    update: { opacity: 1, transform: "translate3d(0,0,0) scale(1)" },
    config: { mass: 1, tension: 120, friction: 26, clamp: false },
    keys: (item) => item.key,
    trail: 150, // Stagger each card animation
    expires: true,
  });

  return (
    <div className="space-y-6">
      {/* Section Title */}
      <SectionTitle title={data.title} />

      {/* News Content Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        {/* Filter tabs with modern design */}
        <div className="flex gap-2 flex-wrap">
          {filters.map((filter: string) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300 ${
                activeFilter === filter
                  ? "bg-gradient-to-r from-primary to-yellow-500 text-black shadow-md transform scale-105"
                  : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-primary/30"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* News cards with circular rotation animation */}
        <div
          className="h-[380px] relative overflow-hidden"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {displayCards.length > 0 ? (
            cardTransitions((style, item) => (
              <animated.div
                style={{
                  ...style,
                  position: "absolute",
                  top: `${item.displayPosition * 120}px`,
                  left: 0,
                  right: 0,
                  zIndex: displayCards.length - item.displayPosition,
                }}
                className="group bg-white/95 backdrop-blur-sm rounded-lg p-4 shadow-lg border border-gray-100 hover:shadow-xl hover:border-primary/20 transition-all duration-500 overflow-hidden h-[110px]"
              >
                {/* Background decoration */}
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-primary/5 to-destructive/5 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                <div className="relative">
                  {/* Header with type badge and date */}
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-gradient-to-r from-primary/10 to-destructive/10 text-primary text-xs font-bold uppercase tracking-wider rounded-full border border-primary/20">
                        {item.type}
                      </span>
                      {item.isLatest && (
                        <span className="px-1.5 py-0.5 bg-gradient-to-r from-destructive to-red-600 text-white text-xs font-bold rounded-full animate-pulse">
                          LATEST
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 bg-gradient-to-r from-green-500 to-green-600 text-white text-xs font-bold rounded-full">
                        ID:{item.originalId} POS:{item.displayPosition}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-1 text-gray-500 text-xs">
                        <svg
                          className="w-3 h-3"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {new Date(item.date).toLocaleDateString()}
                      </div>
                      {item.time && (
                        <div className="flex items-center gap-1 text-gray-500 text-xs mt-1">
                          <svg
                            className="w-3 h-3"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {item.time}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-gray-900 text-sm font-bold leading-tight mb-2 group-hover:text-primary transition-colors duration-300">
                    {item.title}
                  </h3>

                  {/* Description */}
                  <p className="text-gray-600 text-xs leading-relaxed line-clamp-2 mb-2">
                    {item.description}
                  </p>

                  {/* Read more link */}
                  {item.link && (
                    <a
                      href={item.link}
                      className="inline-flex items-center gap-1 text-primary text-xs font-medium hover:text-destructive transition-colors duration-300 group/link"
                    >
                      Read more
                      <svg
                        className="w-3 h-3 transform group-hover/link:translate-x-1 transition-transform duration-300"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17 8l4 4m0 0l-4 4m4-4H3"
                        />
                      </svg>
                    </a>
                  )}
                </div>
              </animated.div>
            ))
          ) : (
            <div className="flex items-center justify-center h-32 text-gray-500 text-sm">
              No news available for this filter
            </div>
          )}
        </div>

        {/* Animation indicator */}
        {sortedAndFilteredItems.length > 1 && (
          <div className="flex justify-center items-center gap-2 mt-3 text-xs text-gray-500">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse animation-delay-100"></div>
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse animation-delay-200"></div>
            </div>
            <span>
              Circular rotation • Step {currentCardIndex + 1} • Latest ID:
              {sortedAndFilteredItems[0]?.id} in position{" "}
              {displayCards.findIndex((c) => c.isLatest)}
            </span>
          </div>
        )}

        {/* View all button with enhanced styling */}
        <div className="pt-3 border-t border-gray-100">
          <Button
            variant="secondary"
            className="w-full flex items-center justify-center gap-2"
          >
            <span>View All News</span>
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
                d="M17 8l4 4m0 0l-4 4m4-4H3"
              />
            </svg>
          </Button>
        </div>
      </div>
    </div>
  );
}
