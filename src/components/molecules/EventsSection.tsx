import { Event } from "../../types/school.types";

interface EventsSectionProps {
  events: Event[];
}

export function EventsSection({ events }: EventsSectionProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleDateString("en-US", { month: "short" });
    return { day, month };
  };

  return (
    <div className="space-y-8">
      {/* Section Header with decorative elements */}
      <div className="relative">
        <div className="absolute -left-4 top-0 w-1 h-16 bg-gradient-to-b from-primary to-destructive rounded-full"></div>
        <h2 className="text-4xl lg:text-5xl font-bold mb-4">
          <span className="bg-gradient-to-r from-primary via-yellow-500 to-destructive bg-clip-text text-transparent">
            Upcoming Events
          </span>
        </h2>
        <div className="w-24 h-1 bg-gradient-to-r from-primary to-destructive rounded-full"></div>
      </div>

      {/* Events Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {events.map((event) => {
          const { day, month } = formatDate(event.date);

          return (
            <div
              key={event.id}
              className="group bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl hover:border-primary/20 transition-all duration-300 relative"
            >
              {/* Background decoration */}
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-primary/5 to-destructive/5 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

              {/* Event Image Header */}
              <div className="relative overflow-hidden aspect-square">
                <div
                  className="w-full h-full bg-center bg-cover bg-no-repeat transition-transform duration-500 group-hover:scale-110"
                  style={{ backgroundImage: `url("${event.image}")` }}
                >
                  {/* Gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>

                  {/* Date Calendar */}
                  <div className="absolute top-2 right-2 bg-white rounded-md shadow-sm overflow-hidden border border-gray-200">
                    <div className="bg-gradient-to-r from-primary to-destructive text-white text-xs font-bold text-center py-0.5 px-2">
                      {month}
                    </div>
                    <div className="bg-white text-gray-900 text-lg font-bold text-center py-1 px-2">
                      {day}
                    </div>
                  </div>

                  {/* Category Badge */}
                  {event.category && (
                    <div className="absolute top-2 left-2">
                      <span className="px-2 py-0.5 bg-white/90 text-gray-700 text-xs font-bold uppercase tracking-wider rounded-full border border-gray-200">
                        {event.category}
                      </span>
                    </div>
                  )}

                  {/* Event Title Overlay */}
                  <div className="absolute bottom-2 left-2 right-2">
                    <h3 className="text-white text-lg font-bold group-hover:text-primary transition-colors duration-300 line-clamp-1 drop-shadow-lg">
                      {event.title}
                    </h3>
                  </div>
                </div>
              </div>

              {/* Event Content */}
              <div className="p-4 space-y-3">
                {/* Description */}
                <p className="text-gray-600 text-xs leading-relaxed line-clamp-2">
                  {event.description}
                </p>

                {/* Event Details */}
                <div className="space-y-1">
                  {event.time && (
                    <div className="flex items-center gap-1 text-gray-500 text-xs">
                      <svg
                        className="w-3 h-3"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span>{event.time}</span>
                    </div>
                  )}
                  {event.location && (
                    <div className="flex items-center gap-1 text-gray-500 text-xs">
                      <svg
                        className="w-3 h-3"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span>{event.location}</span>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2 border-t border-gray-100">
                  <button className="flex-1 px-3 py-1.5 bg-gradient-to-r from-primary/10 to-destructive/10 hover:from-primary hover:to-yellow-500 text-primary hover:text-black font-medium rounded-lg border border-primary/20 hover:border-transparent transition-all duration-300 transform hover:scale-105 text-xs">
                    Learn More
                  </button>
                  {event.registrationLink && (
                    <a
                      href={event.registrationLink}
                      className="px-3 py-1.5 bg-gradient-to-r from-primary to-yellow-500 text-black font-medium rounded-lg hover:shadow-lg transform hover:scale-105 transition-all duration-300 text-xs"
                    >
                      Register
                    </a>
                  )}
                </div>
              </div>

              {/* Bottom accent line */}
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-yellow-500 to-destructive transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
            </div>
          );
        })}
      </div>

      {/* View All Events Button */}
      <div className="text-center pt-4">
        <button className="px-8 py-3 bg-gradient-to-r from-primary to-yellow-500 text-black font-semibold rounded-xl hover:shadow-lg transform hover:scale-105 transition-all duration-300">
          View All Events
        </button>
      </div>
    </div>
  );
}
