export interface PageContent {
  title: string
  heroImage: string
  description: string
}

export const pageContent: Record<string, PageContent> = {
  about: {
    title: "About Us",
    heroImage: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1920&h=1080&fit=crop&q=80",
    description: "St. Vincent Pallotti Korba stands as a beacon of educational excellence, fostering holistic development in every student. Our institution is built on the foundation of providing quality education that combines academic rigor with character building. We believe in nurturing young minds to become responsible global citizens who can contribute meaningfully to society. Our experienced faculty, modern infrastructure, and innovative teaching methodologies create an environment where students can explore their potential and achieve their dreams."
  },
  academics: {
    title: "Academics",
    heroImage: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1920&h=1080&fit=crop&q=80",
    description: "Our comprehensive academic program is designed to challenge and inspire students at every level. From foundational learning to advanced studies, we offer a curriculum that balances traditional academic excellence with modern pedagogical approaches. Our dedicated teachers employ innovative teaching methods, technology integration, and personalized attention to ensure every student reaches their full potential. We focus on developing critical thinking, creativity, and problem-solving skills that will serve our students throughout their lives."
  },
  admissions: {
    title: "Admissions",
    heroImage: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=1920&h=1080&fit=crop&q=80",
    description: "Welcome to the beginning of an exceptional educational journey. Our admissions process is designed to identify students who will thrive in our nurturing yet challenging environment. We seek families who share our commitment to educational excellence and character development. Our admissions team is here to guide you through every step of the process, from initial inquiry to enrollment. We believe in creating a diverse community of learners who will grow together and support each other's success."
  },
  activities: {
    title: "Activities",
    heroImage: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=1920&h=1080&fit=crop&q=80",
    description: "Beyond the classroom, we offer a rich tapestry of extracurricular activities that help students discover their passions and develop new skills. From sports and performing arts to debate clubs and science olympiads, our programs are designed to complement academic learning and foster well-rounded development. These activities provide students with opportunities to build leadership skills, develop teamwork abilities, and gain confidence. We believe that participation in diverse activities is essential for developing the whole person."
  },
  gallery: {
    title: "Gallery",
    heroImage: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=1920&h=1080&fit=crop&q=80",
    description: "Take a visual journey through the vibrant life at St. Vincent Pallotti Korba. Our gallery showcases the dynamic learning environment, student achievements, cultural celebrations, and memorable moments that define our school community. From classroom interactions to sporting events, from science exhibitions to cultural performances, these images capture the essence of our educational philosophy in action. Every photograph tells a story of growth, discovery, and the joy of learning that characterizes our school experience."
  },
  contact: {
    title: "Contact",
    heroImage: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=1920&h=1080&fit=crop&q=80",
    description: "We welcome the opportunity to connect with prospective families and answer any questions about our school community. Our dedicated staff is ready to provide information about our programs, facilities, and admission process. Whether you're considering enrollment, have questions about our curriculum, or simply want to learn more about our educational philosophy, we're here to help. We believe that open communication between school and families is essential for student success."
  }
}