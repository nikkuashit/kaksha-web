import { PrincipalMessage as PrincipalMessageType } from '../../types/school.types'

interface PrincipalMessageProps {
  data: PrincipalMessageType
}

export function PrincipalMessage({ data }: PrincipalMessageProps) {
  return (
    <div className="relative">
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="bg-gradient-to-r from-primary via-yellow-500 to-destructive bg-clip-text text-transparent">
              Message from Our Principal
            </span>
          </h2>
          <div className="w-24 h-1 bg-gradient-to-r from-primary to-destructive mx-auto rounded-full"></div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-0">
            
            {/* Principal Photo Side */}
            <div className="lg:col-span-2 bg-gradient-to-br from-primary/10 via-primary/5 to-destructive/10 p-8 lg:p-12 flex flex-col items-center justify-center relative">
              {/* Decorative elements */}
              <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-primary/30"></div>
              <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-destructive/30"></div>
              
              {/* Photo */}
              <div className="relative mb-6">
                <div className="w-48 h-48 rounded-full overflow-hidden border-4 border-white shadow-2xl relative z-10">
                  <img
                    src={data.image}
                    alt={data.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Glow effect */}
                <div className="absolute inset-0 w-48 h-48 rounded-full bg-gradient-to-br from-primary/20 to-destructive/20 blur-xl -z-10"></div>
              </div>
              
              {/* Principal Info */}
              <div className="text-center">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{data.name}</h3>
                <p className="text-lg font-semibold bg-gradient-to-r from-primary to-destructive bg-clip-text text-transparent mb-1">
                  {data.designation}
                </p>
                {data.qualification && (
                  <p className="text-sm text-gray-600 font-medium">{data.qualification}</p>
                )}
                
                {/* Quote icon */}
                <div className="mt-6">
                  <svg className="w-8 h-8 mx-auto text-primary/40" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-10zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h4v10h-10z"/>
                  </svg>
                </div>
              </div>
            </div>

            {/* Message Content Side */}
            <div className="lg:col-span-3 p-8 lg:p-12 flex flex-col justify-center">
              <div className="space-y-6">
                <div>
                  <h4 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4 leading-tight">
                    Welcome to Our School Family
                  </h4>
                  <div className="w-16 h-1 bg-gradient-to-r from-primary to-destructive rounded-full mb-6"></div>
                </div>
                
                <div className="prose prose-lg max-w-none">
                  <p className="text-gray-700 leading-relaxed text-lg">
                    {data.message}
                  </p>
                </div>

                {/* Call to Action */}
                <div className="flex flex-col sm:flex-row gap-4 pt-6">
                  <button className="px-6 py-3 bg-gradient-to-r from-primary to-yellow-500 text-black font-semibold rounded-full hover:shadow-lg transform hover:scale-105 transition-all duration-300">
                    Schedule a Meeting
                  </button>
                  <button className="px-6 py-3 border-2 border-primary text-primary font-semibold rounded-full hover:bg-primary hover:text-black transition-all duration-300">
                    Read Full Message
                  </button>
                </div>

                {/* Decorative signature line */}
                <div className="pt-8 border-t border-gray-100">
                  <div className="flex items-center gap-4">
                    <div className="flex-1 h-px bg-gradient-to-r from-primary/50 to-transparent"></div>
                    <span className="text-sm font-medium text-gray-500">With warm regards</span>
                    <div className="flex-1 h-px bg-gradient-to-l from-destructive/50 to-transparent"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}