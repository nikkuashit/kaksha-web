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
  },
  // About subsections
  "about-us": {
    title: "About Us",
    heroImage: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1920&h=1080&fit=crop&q=80",
    description: "St. Vincent Pallotti Korba stands as a beacon of educational excellence, fostering holistic development in every student. Our institution is built on the foundation of providing quality education that combines academic rigor with character building. We believe in nurturing young minds to become responsible global citizens who can contribute meaningfully to society."
  },
  "mandatory-disclosure": {
    title: "Mandatory Disclosure",
    heroImage: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1920&h=1080&fit=crop&q=80",
    description: "In compliance with CBSE guidelines, we provide complete transparency regarding our school's operations, facilities, staff qualifications, and academic performance. This disclosure ensures that parents and stakeholders have access to all essential information about our institution."
  },
  "message-principal": {
    title: "Message from Principal",
    heroImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1920&h=1080&fit=crop&q=80",
    description: "Welcome to St. Vincent Pallotti School, where we are committed to nurturing young minds and shaping future leaders. Our dedicated team of educators works tirelessly to provide a learning environment that promotes academic excellence, character development, and holistic growth."
  },
  "pallotti-group": {
    title: "Pallotti Group",
    heroImage: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1920&h=1080&fit=crop&q=80",
    description: "The Pallotti Group represents a network of educational institutions dedicated to excellence in education. Founded on the principles of St. Vincent Pallotti, we are committed to providing quality education that develops both the mind and character of our students."
  },
  // Facilities subsections
  "smart-class": {
    title: "Smart Class",
    heroImage: "https://images.unsplash.com/photo-1581726690015-c9861bcce2ba?w=1920&h=1080&fit=crop&q=80",
    description: "Our smart classrooms are equipped with interactive whiteboards, projectors, and audio-visual systems that enhance the learning experience through technology integration and multimedia content delivery."
  },
  "library": {
    title: "Library",
    heroImage: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1920&h=1080&fit=crop&q=80",
    description: "Our well-stocked library provides a quiet and conducive environment for reading, research, and academic pursuits with a vast collection of books, journals, and digital resources."
  },
  "bio-lab": {
    title: "Biology Laboratory",
    heroImage: "https://images.unsplash.com/photo-1582719471384-894fbb16e074?w=1920&h=1080&fit=crop&q=80",
    description: "Our biology laboratory is fully equipped with modern instruments and specimens, providing students with hands-on experience in biological sciences and research methodologies."
  },
  "physics-lab": {
    title: "Physics Laboratory",
    heroImage: "https://images.unsplash.com/photo-1518152006812-edab29b069ac?w=1920&h=1080&fit=crop&q=80",
    description: "The physics laboratory features state-of-the-art equipment and apparatus that enable students to conduct experiments and understand fundamental principles of physics through practical application."
  },
  "chemistry-lab": {
    title: "Chemistry Laboratory",
    heroImage: "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=1920&h=1080&fit=crop&q=80",
    description: "Our chemistry laboratory provides a safe and well-ventilated environment for chemical experiments, equipped with all necessary safety equipment and modern analytical instruments."
  },
  "computer-lab": {
    title: "Computer Laboratory",
    heroImage: "https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=1920&h=1080&fit=crop&q=80",
    description: "The computer laboratory is equipped with modern computers, high-speed internet connectivity, and the latest software applications to enhance digital literacy and programming skills."
  },
  "playground": {
    title: "Playground",
    heroImage: "https://images.unsplash.com/photo-1606155590171-80814c2d48b8?w=1920&h=1080&fit=crop&q=80",
    description: "Our spacious playground and sports facilities provide students with opportunities for physical fitness, team sports, and recreational activities that promote overall health and well-being."
  },
  "auditorium": {
    title: "Auditorium",
    heroImage: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1920&h=1080&fit=crop&q=80",
    description: "Our modern auditorium hosts cultural events, educational seminars, and various school functions, providing an excellent platform for students to showcase their talents and build confidence."
  },
  "cafeteria": {
    title: "Cafeteria",
    heroImage: "https://images.unsplash.com/photo-1567521464027-f491399b6e38?w=1920&h=1080&fit=crop&q=80",
    description: "Our hygienic cafeteria serves nutritious and delicious meals, providing a comfortable dining environment for students and staff with a focus on health and nutrition."
  },
  "transport": {
    title: "Transport Facility",
    heroImage: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=1920&h=1080&fit=crop&q=80",
    description: "We provide safe and reliable transport services with well-maintained buses and trained drivers, ensuring comfortable and secure commute for students across various routes."
  },
  // Admission subsections
  "admission-policy": {
    title: "Admission Policy",
    heroImage: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=1920&h=1080&fit=crop&q=80",
    description: "Our admission policy is designed to ensure fair and transparent selection process based on merit and compatibility with our educational philosophy and values."
  },
  "admission-timing": {
    title: "Admission Timing",
    heroImage: "https://images.unsplash.com/photo-1606761568499-6d2451b23c66?w=1920&h=1080&fit=crop&q=80",
    description: "Admission applications are typically accepted from November to February for the upcoming academic year, with entrance tests and interviews conducted as per the schedule."
  },
  "fee-structure": {
    title: "Fee Structure",
    heroImage: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=1920&h=1080&fit=crop&q=80",
    description: "Our fee structure is competitive and transparent, designed to provide value for quality education while ensuring accessibility to deserving students through various scholarship programs."
  },
  // Academic subsections
  "curriculum": {
    title: "Curriculum",
    heroImage: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1920&h=1080&fit=crop&q=80",
    description: "Our curriculum follows CBSE guidelines while incorporating innovative teaching methodologies, project-based learning, and practical applications to ensure comprehensive development."
  },
  "teaching-methodology": {
    title: "Teaching Methodology",
    heroImage: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1920&h=1080&fit=crop&q=80",
    description: "We employ diverse teaching methodologies including interactive sessions, group activities, experimental learning, and technology integration to cater to different learning styles."
  },
  "assessment": {
    title: "Assessment",
    heroImage: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=1920&h=1080&fit=crop&q=80",
    description: "Our assessment system is comprehensive and continuous, focusing not just on academic performance but also on skill development, participation, and overall progress."
  },
  "co-curricular": {
    title: "Co-curricular Activities",
    heroImage: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=1920&h=1080&fit=crop&q=80",
    description: "We offer a wide range of co-curricular activities including sports, arts, music, drama, and clubs that help students explore their interests and develop diverse skills."
  },
  "student-support": {
    title: "Student Support",
    heroImage: "https://images.unsplash.com/photo-1515378960530-7c0da6231fb1?w=1920&h=1080&fit=crop&q=80",
    description: "Our student support services include counseling, academic assistance, career guidance, and personal development programs to ensure every student receives the help they need."
  },
  "achievements": {
    title: "Achievements",
    heroImage: "https://images.unsplash.com/photo-1596464716127-f2a82984de30?w=1920&h=1080&fit=crop&q=80",
    description: "Our students consistently excel in academics, sports, and various competitions, bringing laurels to the school and demonstrating the effectiveness of our educational approach."
  },
  // Gallery subsections
  "photo-gallery": {
    title: "Photo Gallery",
    heroImage: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=1920&h=1080&fit=crop&q=80",
    description: "Browse through our collection of photographs capturing memorable moments, achievements, events, and daily life at St. Vincent Pallotti School."
  },
  "e-magazine": {
    title: "E-Magazine",
    heroImage: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=1920&h=1080&fit=crop&q=80",
    description: "Our digital magazine showcases student creativity, academic achievements, school events, and educational articles created by students and faculty."
  },
  "media-events": {
    title: "Media Events",
    heroImage: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=1920&h=1080&fit=crop&q=80",
    description: "Stay updated with our school's media coverage, press releases, and coverage of significant events and achievements in local and national media."
  },
  "virtual-tour": {
    title: "Virtual Tour",
    heroImage: "https://images.unsplash.com/photo-1562774053-701939374585?w=1920&h=1080&fit=crop&q=80",
    description: "Take a virtual tour of our campus and facilities from the comfort of your home, exploring classrooms, laboratories, library, and other important areas."
  },
  "annual-function": {
    title: "Annual Function",
    heroImage: "https://images.unsplash.com/photo-1511578314322-379afb476865?w=1920&h=1080&fit=crop&q=80",
    description: "Highlights from our annual function showcasing cultural performances, academic achievements, and celebrations that bring our school community together."
  },
  // CBSE Disclosures
  "mandatory-public-disclosure": {
    title: "Mandatory Public Disclosure",
    heroImage: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1920&h=1080&fit=crop&q=80",
    description: "Complete information about our school as mandated by CBSE, including infrastructure, faculty qualifications, academic performance, and other essential details."
  },
  "cbse-documents": {
    title: "CBSE Documents",
    heroImage: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=1920&h=1080&fit=crop&q=80",
    description: "Access important CBSE documents including affiliation certificate, recognition documents, and other official papers related to our CBSE status."
  },
  "results": {
    title: "Academic Results",
    heroImage: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=1920&h=1080&fit=crop&q=80",
    description: "View our academic performance records, board exam results, and statistical analysis of student achievements over the years."
  },
  // Downloads
  "booklist": {
    title: "Book List",
    heroImage: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1920&h=1080&fit=crop&q=80",
    description: "Download the complete list of prescribed textbooks and reference materials for all classes and subjects for the current academic year."
  },
  "homework": {
    title: "Homework",
    heroImage: "https://images.unsplash.com/photo-1606761568499-6d2451b23c66?w=1920&h=1080&fit=crop&q=80",
    description: "Access daily homework assignments, project guidelines, and submission deadlines for all classes and subjects."
  },
  "sample-papers": {
    title: "Sample Papers",
    heroImage: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=1920&h=1080&fit=crop&q=80",
    description: "Download sample question papers, previous year papers, and practice tests to help students prepare effectively for examinations."
  },
  "study-material": {
    title: "Study Material",
    heroImage: "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1920&h=1080&fit=crop&q=80",
    description: "Access additional study materials, notes, presentations, and educational resources provided by our faculty to supplement classroom learning."
  }
}