import Marquee from "react-fast-marquee";

interface SchoolMarqueeProps {
  text?: string;
  className?: string;
  speed?: number;
}

export function SchoolMarquee({
  text = "📢 Welcome to our School Portal! Admissions are now open for Academic Year 2024-25. Apply online today! 🎓 | Excellence in Education | Character Building | Holistic Development | Join us for Quality Education! 📚",
  className = "",
  speed = 50
}: SchoolMarqueeProps) {
  return (
    <div className={`w-full bg-blue-600 text-white py-2 ${className}`}>
      <Marquee speed={speed} gradient={false}>
        <span className="text-sm font-medium px-8">
          {text}
        </span>
      </Marquee>
    </div>
  );
}