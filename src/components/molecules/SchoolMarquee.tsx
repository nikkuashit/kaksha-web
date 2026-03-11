import { useState, useEffect } from "react";
import Marquee from "react-fast-marquee";
import { marqueeApi, Marquee as MarqueeType } from "../../services/api/marqueeApi";

interface SchoolMarqueeProps {
  className?: string;
  speed?: number;
}

export function SchoolMarquee({
  className = "",
  speed = 50
}: SchoolMarqueeProps) {
  const [marquees, setMarquees] = useState<MarqueeType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMarquees = async () => {
      try {
        const data = await marqueeApi.getMarquees();
        // Filter active marquees and sort by display_order
        const activeMarquees = data
          .filter((m) => m.is_active)
          .sort((a, b) => a.display_order - b.display_order);
        setMarquees(activeMarquees);
      } catch (error) {
        console.error("Error fetching marquees:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMarquees();
  }, []);

  // Don't render if no marquees or still loading
  if (loading || marquees.length === 0) {
    return null;
  }

  // Combine all marquee texts with separators
  const combinedText = marquees.map((m) => m.text).join(" | ");

  return (
    <div className={`w-full bg-blue-600 text-white py-2 ${className}`}>
      <Marquee speed={speed} gradient={false}>
        {marquees.map((marquee, index) => (
          <span key={marquee.id} className="text-sm font-medium px-4 inline-flex items-center gap-2">
            {marquee.is_new && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-yellow-400 text-yellow-900 animate-pulse">
                NEW
              </span>
            )}
            {marquee.link ? (
              <a
                href={marquee.link}
                className="hover:underline"
                target={marquee.link.startsWith("http") ? "_blank" : "_self"}
                rel={marquee.link.startsWith("http") ? "noopener noreferrer" : undefined}
              >
                {marquee.text}
              </a>
            ) : (
              marquee.text
            )}
            {index < marquees.length - 1 && <span className="mx-4">|</span>}
          </span>
        ))}
      </Marquee>
    </div>
  );
}