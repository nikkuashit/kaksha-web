/* eslint-disable @typescript-eslint/no-explicit-any */

// School Configuration
export interface SchoolConfig {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  cbse: {
    affiliationNumber: string;
    schoolCode: string;
  };
  socialMedia: {
    facebook?: string;
    instagram?: string;
    youtube?: string;
  };
}

// Navigation
export interface NavigationItem {
  id: string;
  title: string;
  href: string;
  order: number;
  showInNavigation: boolean;
  isExternal?: boolean;
  externalUrl?: string;
}

export interface NavigationConfig {
  brand: {
    name: string;
    logo?: string;
  };
  menu: NavigationItem[];
}

// Content Types
export interface Course {
  id: string;
  title: string;
  description: string;
  image: string;
  category?: string;
  grade?: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  image: string;
  date: string;
  time?: string;
  location?: string;
  category?: string;
  registrationLink?: string;
}

export interface NewsItem {
  id: string;
  title: string;
  description: string;
  date: string;
  time?: string;
  type: string;
  link?: string;
}

export interface GalleryImage {
  id: string;
  url: string;
  caption?: string;
  category?: string;
}

export interface AboutSection {
  title: string;
  content: string;
  highlights?: string[];
}

export interface PrincipalMessage {
  name: string;
  designation: string;
  qualification?: string;
  image: string;
  message: string;
}

// Page Sections
export interface PageSection {
  id: string;
  title: string;
  type:
    | "about"
    | "news"
    | "courses"
    | "events"
    | "gallery"
    | "hero"
    | "principal"
    | "text"
    | "cards";
  enabled: boolean;
  showInLandingPage: boolean;
  order: number;
  content: any;
  component?: PageComponentKey;
}

// Complete School Data
export interface SchoolData {
  config: {
    school: SchoolConfig;
    navigation: NavigationConfig;
  };
  sections: PageSection[];
}

// Footer Data
export interface FooterData {
  school: SchoolConfig;
  quickLinks: Array<{ name: string; href: string }>;
  importantLinks: Array<{ name: string; href: string }>;
  newsletter: {
    enabled: boolean;
    placeholder: string;
  };
}

export interface PageData {
  title: string;
  subtitle?: string;
  heroImage?: string;
  sections: PageSection[];
  showFilters?: boolean;
  filters?: string[];
}

type PageComponentKey =
  | "AcademicsOverview"
  | "AcademicsPrograms"
  | "AdmissionsProcess"
  | "AboutMission"
  | "AboutValues"
  | "RecentNews"
  | "StudentActivities"
  | "StudentClubs";

export const academicsData: PageData = {
  title: "Academics",
  subtitle:
    "Excellence in Education - Nurturing minds for tomorrow's challenges",
  heroImage:
    "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&h=400&fit=crop",
  sections: [
    {
      id: "overview",
      title: "Academic Excellence",
      type: "text",
      component: "AcademicsOverview",
      enabled: true,
      showInLandingPage: false,
      order: 1,
      content: {}, // fill as needed
    },
    {
      id: "programs",
      title: "Academic Programs",
      type: "cards",
      component: "AcademicsPrograms",
      enabled: true,
      showInLandingPage: false,
      order: 1,
      content: [
        {
          title: "Science & Technology",
          description:
            "Advanced STEM curriculum with modern laboratories and research opportunities.",
          image:
            "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=400&h=300&fit=crop",
        },
        {
          title: "Mathematics",
          description:
            "Comprehensive math program from basic arithmetic to advanced calculus.",
          image:
            "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&h=300&fit=crop",
        },
        {
          title: "Languages & Literature",
          description:
            "Multi-language curriculum fostering communication and cultural understanding.",
          image:
            "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=300&fit=crop",
        },
      ],
    },
  ],
};

export const admissionsData: PageData = {
  title: "Admissions",
  subtitle: "Join Our Learning Community - Start your journey with us",
  heroImage:
    "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=800&h=400&fit=crop",
  sections: [
    {
      id: "process",
      title: "Admission Process",
      type: "text",
      component: "AdmissionsProcess",
      enabled: true,
      showInLandingPage: false,
      order: 1,
      content: {}, // fill as needed
    },
  ],
};

export const aboutData: PageData = {
  title: "About Us",
  subtitle: "A Legacy of Excellence in Education",
  sections: [
    {
      id: "mission",
      title: "Our Mission",
      type: "text",
      component: "AboutMission",
      enabled: true,
      showInLandingPage: false,
      order: 1,
      content: {}, // fill as needed
    },
    {
      id: "values",
      title: "Our Values",
      type: "cards",
      component: "AboutValues",
      enabled: true,
      showInLandingPage: false,
      order: 1,
      content: [
        {
          title: "Excellence",
          description: "We strive for the highest standards in all that we do.",
          icon: "🎓",
        },
        {
          title: "Integrity",
          description: "We act with honesty, transparency, and moral courage.",
          icon: "⭐",
        },
        {
          title: "Community",
          description: "We foster a supportive and inclusive environment.",
          icon: "🤝",
        },
      ],
    },
  ],
};

export const newsData: PageData = {
  title: "News & Events",
  subtitle: "Stay updated with our latest happenings",
  showFilters: true,
  filters: ["All", "News", "Events", "Achievements"],
  sections: [
    {
      id: "recent-news",
      title: "Recent Updates",
      type: "text",
      component: "RecentNews",
      enabled: true,
      showInLandingPage: false,
      order: 1,
      content: [
        {
          title: "Science Fair Highlights",
          description:
            "The annual science fair showcased innovative projects from students across all grades, highlighting their creativity and scientific knowledge.",
          date: "August 20, 2024",
          time: "10:00 AM",
        },
        {
          title: "Debate Team Wins Championship",
          description:
            "The school's debate team won the regional championship, demonstrating their exceptional debating skills and teamwork.",
          date: "August 15, 2024",
          time: "2:30 PM",
        },
        {
          title: "Charity Run Success",
          description:
            "The school's annual charity run raised over $5,000 for local community support, with participation from students, staff, and parents.",
          date: "August 10, 2024",
          time: "9:15 AM",
        },
      ],
    },
  ],
};

export const studentLifeData: PageData = {
  title: "Student Life",
  subtitle: "Beyond Academics - A vibrant campus experience",
  heroImage:
    "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&h=400&fit=crop",
  sections: [
    {
      id: "activities",
      title: "Extracurricular Activities",
      type: "text",
      component: "StudentActivities",
      enabled: true,
      showInLandingPage: false,
      order: 1,
      content: {}, // fill as needed
    },
    {
      id: "clubs",
      title: "Student Organizations",
      type: "cards",
      component: "StudentClubs",
      enabled: true,
      showInLandingPage: false,
      order: 1,
      content: [
        {
          title: "Drama Club",
          description:
            "Express creativity through theatrical performances and storytelling.",
          image:
            "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=400&h=300&fit=crop",
        },
        {
          title: "Science Club",
          description:
            "Explore scientific concepts through hands-on experiments and research.",
          image:
            "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=400&h=300&fit=crop",
        },
        {
          title: "Sports Teams",
          description:
            "Compete in various sports and develop teamwork and athletic skills.",
          image:
            "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=300&fit=crop",
        },
      ],
    },
  ],
};

// Complete School Data with all content
export const schoolData: SchoolData = {
  config: {
    school: {
      name: "St. Vincent Pallotti Korba",
      tagline: "Excellence in Education Since 2007",
      address: "Podibahar, Korba, Chhattisgarh",
      phone: "+91 (0)7759 238 XXX",
      email: "info@stvincentpallottikorba.edu.in",
      cbse: {
        affiliationNumber: "3330106",
        schoolCode: "15244",
      },
      socialMedia: {
        facebook: "#",
        instagram: "#",
        youtube: "#",
      },
    },
    navigation: {
      brand: {
        name: "St. Vincent Pallotti Korba",
        logo: "/src/assets/logo.png",
      },
      menu: [
        {
          id: "home",
          title: "Home",
          href: "/",
          order: 1,
          showInNavigation: true,
        },
        {
          id: "about",
          title: "About",
          href: "/about",
          order: 2,
          showInNavigation: true,
        },
        {
          id: "academics",
          title: "Academics",
          href: "/academics",
          order: 3,
          showInNavigation: true,
        },
        {
          id: "admissions",
          title: "Admissions",
          href: "/admissions",
          order: 4,
          showInNavigation: true,
        },
        {
          id: "activities",
          title: "Activities",
          href: "/activities",
          order: 5,
          showInNavigation: true,
        },
        {
          id: "gallery",
          title: "Gallery",
          href: "/gallery",
          order: 6,
          showInNavigation: true,
        },
        {
          id: "contact",
          title: "Contact",
          href: "/contact",
          order: 7,
          showInNavigation: true,
        },
      ],
    },
  },
  sections: [
    {
      id: "about",
      title: "About Us",
      type: "about",
      enabled: true,
      showInLandingPage: true,
      order: 2,
      content: {
        title: "About Us",
        content:
          "St. Vincent Pallotti Korba is a leading educational institution committed to fostering academic excellence and personal growth. Our dedicated faculty and staff provide a supportive and challenging environment where students can thrive. We offer a comprehensive curriculum designed to prepare students for success in college and beyond. Our vibrant campus community encourages students to explore their interests, develop their talents, and become engaged global citizens.",
      },
    },
    {
      id: "news",
      title: "Latest News",
      type: "news",
      enabled: true,
      showInLandingPage: true,
      order: 3,
      content: {
        items: [
          {
            id: "news1",
            title: "Science Fair Highlights",
            description:
              "The annual science fair showcased innovative projects from students across all grades, highlighting their creativity and scientific knowledge.",
            date: "2024-08-20",
            time: "10:00 AM",
            type: "academics",
            link: "#",
          },
          {
            id: "news2",
            title: "Debate Team Wins Championship",
            description:
              "The school's debate team won the regional championship, demonstrating their exceptional debating skills and teamwork.",
            date: "2024-08-15",
            time: "2:30 PM",
            type: "events",
            link: "#",
          },
          {
            id: "news3",
            title: "Charity Run Success",
            description:
              "The school's annual charity run raised over $5,000 for local community support, with participation from students, staff, and parents.",
            date: "2024-08-10",
            time: "9:15 AM",
            type: "events",
            link: "#",
          },
        ],
        filters: ["All", "Academics", "Events"],
      },
    },
    {
      id: "courses",
      title: "Academic Programs",
      type: "courses",
      enabled: true,
      showInLandingPage: true,
      order: 4,
      content: [
        {
          id: "course1",
          title: "Mathematics",
          description:
            "Comprehensive math program from basic arithmetic to advanced calculus, fostering analytical thinking and problem-solving skills.",
          image:
            "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&h=300&fit=crop",
          category: "core",
          grade: "K-12",
        },
        {
          id: "course2",
          title: "Science & Technology",
          description:
            "Advanced STEM curriculum with modern laboratories and research opportunities for future innovators.",
          image:
            "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=400&h=300&fit=crop",
          category: "core",
          grade: "K-12",
        },
        {
          id: "course3",
          title: "Languages & Literature",
          description:
            "Multi-language curriculum fostering communication skills and cultural understanding through literature.",
          image:
            "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=300&fit=crop",
          category: "core",
          grade: "K-12",
        },
        {
          id: "course4",
          title: "Arts & Creativity",
          description:
            "Express creativity through various art forms, music, and creative expression programs.",
          image:
            "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=400&h=300&fit=crop",
          category: "elective",
          grade: "K-12",
        },
      ],
    },
    {
      id: "events",
      title: "Upcoming Events",
      type: "events",
      enabled: true,
      showInLandingPage: true,
      order: 5,
      content: [
        {
          id: "event1",
          title: "Annual Science Fair",
          description:
            "Join us for our annual science fair where students showcase their innovative projects and discoveries.",
          image:
            "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=400&h=300&fit=crop",
          date: "2024-09-15",
          time: "10:00 AM - 4:00 PM",
          location: "School Auditorium",
          category: "academic",
          registrationLink: "#",
        },
        {
          id: "event2",
          title: "Sports Day Championship",
          description:
            "Annual sports day featuring various competitions and athletic events for all grade levels.",
          image:
            "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=300&fit=crop",
          date: "2024-09-22",
          time: "9:00 AM - 5:00 PM",
          location: "School Sports Ground",
          category: "sports",
          registrationLink: "#",
        },
        {
          id: "event3",
          title: "Cultural Festival",
          description:
            "Celebrate diversity and talent at our annual cultural festival with performances and exhibitions.",
          image:
            "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=400&h=300&fit=crop",
          date: "2024-10-05",
          time: "6:00 PM - 9:00 PM",
          location: "School Auditorium",
          category: "cultural",
          registrationLink: "#",
        },
      ],
    },
    {
      id: "gallery",
      title: "School Gallery",
      type: "gallery",
      enabled: true,
      showInLandingPage: true,
      order: 6,
      content: [
        {
          id: "img1",
          url: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=400&h=400&fit=crop",
          caption: "Students engaged in collaborative learning",
          category: "campus",
        },
        {
          id: "img2",
          url: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=400&h=400&fit=crop",
          caption: "State-of-the-art science laboratory",
          category: "campus",
        },
        {
          id: "img3",
          url: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=400&h=400&fit=crop",
          caption: "Annual sports day celebrations",
          category: "events",
        },
        {
          id: "img4",
          url: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=400&h=400&fit=crop",
          caption: "Cultural performance by students",
          category: "activities",
        },
        {
          id: "img5",
          url: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=400&h=400&fit=crop",
          caption: "Modern classroom environment",
          category: "campus",
        },
        {
          id: "img6",
          url: "https://images.unsplash.com/photo-1562774053-701939374585?w=400&h=400&fit=crop",
          caption: "Library and study areas",
          category: "campus",
        },
      ],
    },
    {
      id: "principal",
      title: "Principal's Message",
      type: "principal",
      enabled: true,
      showInLandingPage: true,
      order: 7,
      content: {
        name: "Dr. Maria Joseph",
        designation: "Principal",
        qualification: "M.Ed., Ph.D. in Educational Leadership",
        image:
          "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=400&h=400&fit=crop",
        message:
          "Welcome to St. Vincent Pallotti Korba, where we believe every child has the potential to excel. Our commitment to holistic education ensures that students not only achieve academic excellence but also develop strong character, critical thinking skills, and a sense of social responsibility. We strive to create an environment where learning is joyful, meaningful, and transformative.",
      },
    },
  ],
};

// Footer Configuration
export const footerData: FooterData = {
  school: schoolData.config.school,
  quickLinks: [
    { name: "About", href: "/" },
    { name: "Admissions", href: "/" },
    { name: "Academics", href: "/" },
    { name: "Activities", href: "/" },
    { name: "Gallery", href: "/" },
    { name: "Contact Us", href: "/" },
  ],
  importantLinks: [
    { name: "CBSE Portal", href: "/" },
    { name: "Student Portal", href: "/" },
    { name: "Staff Portal", href: "/" },
    { name: "Exam Results", href: "/" },
    { name: "Fee Payment", href: "/" },
    { name: "Transport", href: "/" },
  ],
  newsletter: {
    enabled: true,
    placeholder: "Enter your email",
  },
};
