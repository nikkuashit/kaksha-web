import { Course } from '../../types/school.types'

interface CoursesSectionProps {
  courses: Course[]
}

export function CoursesSection({ courses }: CoursesSectionProps) {
  return (
    <div className="space-y-6 md:space-y-8">
      {/* Section Header with decorative elements */}
      <div className="relative">
        <div className="absolute -left-2 md:-left-4 top-0 w-1 h-12 md:h-16 bg-gradient-to-b from-primary to-destructive rounded-full"></div>
        <h2 className="text-2xl md:text-4xl lg:text-5xl font-bold mb-4">
          <span className="bg-gradient-to-r from-primary via-yellow-500 to-destructive bg-clip-text text-transparent">
            Our Academic Programs
          </span>
        </h2>
        <div className="w-16 md:w-24 h-1 bg-gradient-to-r from-primary to-destructive rounded-full"></div>
      </div>

      {/* Courses Grid - Responsive */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        {courses.slice(0, 4).map((course, index) => (
          <div 
            key={course.id} 
            className="group bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl hover:border-primary/20 transition-all duration-300 relative"
          >
            {/* Background decoration */}
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-primary/5 to-destructive/5 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            
            {/* Course Icon Header */}
            <div className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-yellow-50 to-destructive/10 aspect-square">
              {/* Background decoration */}
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-destructive/5"></div>
              
              {/* Course Icon */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-16 h-16 md:w-18 md:h-18 lg:w-20 lg:h-20 bg-gradient-to-br from-primary to-destructive rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                  {index === 0 && (
                    // Mathematics/Science Icon
                    <svg className="w-8 h-8 md:w-9 md:h-9 lg:w-10 lg:h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/>
                    </svg>
                  )}
                  {index === 1 && (
                    // Language/Literature Icon
                    <svg className="w-8 h-8 md:w-9 md:h-9 lg:w-10 lg:h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M21 4H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zM3 18V6h8v12H3zm10-6h8v6h-8v-6zm8-4v2h-8V8h8z"/>
                    </svg>
                  )}
                  {index === 2 && (
                    // Science/Lab Icon
                    <svg className="w-8 h-8 md:w-9 md:h-9 lg:w-10 lg:h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M9 2v6l-2 2v12h10V10l-2-2V2H9zm2 16c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm1-4h-2v-2h2v2zm0-4h-2V8h2v2z"/>
                    </svg>
                  )}
                  {index === 3 && (
                    // Arts/Creative Icon
                    <svg className="w-8 h-8 md:w-9 md:h-9 lg:w-10 lg:h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                    </svg>
                  )}
                  {index === 4 && (
                    // Sports/Physical Education Icon
                    <svg className="w-8 h-8 md:w-9 md:h-9 lg:w-10 lg:h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.94-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                    </svg>
                  )}
                  {index >= 5 && (
                    // Default Education Icon
                    <svg className="w-8 h-8 md:w-9 md:h-9 lg:w-10 lg:h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.909V17h2V9L12 3z"/>
                    </svg>
                  )}
                </div>
              </div>
              
              {/* Course level badge */}
              <div className="absolute top-2 left-2 md:top-3 md:left-3">
                <span className="px-1.5 py-0.5 md:px-2 md:py-0.5 bg-white/90 text-gray-800 text-xs font-bold rounded-full shadow-sm">
                  Grade {index + 1}
                </span>
              </div>

              {/* Featured badge for first course */}
              {index === 0 && (
                <div className="absolute top-2 right-2 md:top-3 md:right-3">
                  <span className="px-1 py-0.5 md:px-1.5 md:py-0.5 bg-gradient-to-r from-destructive to-red-600 text-white text-xs font-bold rounded-full animate-pulse shadow-sm">
                    <span className="hidden sm:inline">FEATURED</span>
                    <span className="sm:hidden">★</span>
                  </span>
                </div>
              )}
            </div>

            {/* Course Content */}
            <div className="p-3 md:p-4 relative">
              {/* Course Title */}
              <h3 className="text-base md:text-lg font-bold text-gray-900 mb-2 group-hover:text-primary transition-colors duration-300">
                {course.title}
              </h3>

              {/* Course Description */}
              <p className="text-gray-600 text-xs md:text-sm leading-relaxed mb-3 line-clamp-2">
                {course.description}
              </p>

              {/* Course Features */}
              <div className="flex flex-wrap gap-1 mb-3">
                <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 text-xs font-medium rounded-full border border-blue-100">
                  CBSE
                </span>
                <span className="px-1.5 py-0.5 bg-green-50 text-green-700 text-xs font-medium rounded-full border border-green-100">
                  Interactive
                </span>
                <span className="px-1.5 py-0.5 bg-purple-50 text-purple-700 text-xs font-medium rounded-full border border-purple-100">
                  <span className="hidden sm:inline">Expert Faculty</span>
                  <span className="sm:hidden">Expert</span>
                </span>
              </div>

              {/* Action Button */}
              <button className="w-full px-3 py-1.5 md:py-2 bg-gradient-to-r from-primary/10 to-destructive/10 hover:from-primary hover:to-yellow-500 text-primary hover:text-black font-medium text-sm rounded-lg border border-primary/20 hover:border-transparent transition-all duration-300 transform hover:scale-105">
                Learn More
              </button>
            </div>

            {/* Bottom accent line */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-yellow-500 to-destructive transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
          </div>
        ))}
      </div>

    </div>
  )
}