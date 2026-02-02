import { Link } from '@tanstack/react-router'

// Footer data - should ideally come from API/CMS
const footerData = {
    school: {
        name: "St. Vincent Pallotti School",
        address: "Podibahar, Korba, Chhattisgarh",
        phone: "+91 (0)7759 238 XXX",
        email: "info@stvincentpallottikorba.edu.in"
    },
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
    }
}

const Footer = () => {
    const { school, quickLinks, importantLinks, newsletter } = footerData
    return (
        <footer className="relative bg-gray-50 overflow-hidden">
            {/* Static Wave SVG */}
            <div className="absolute top-0 left-0 w-full overflow-hidden">
                <svg
                    className="relative block w-full h-24"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 1200 120"
                    preserveAspectRatio="none"
                >
                    {/* Gradient Definitions - Updated to match theme */}
                    <defs>
                        <linearGradient id="waveGradient1" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.9" />
                            <stop offset="50%" stopColor="#3b82f6" stopOpacity="1.0" />
                            <stop offset="100%" stopColor="#1e40af" stopOpacity="0.9" />
                        </linearGradient>
                        <linearGradient id="waveGradient2" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#1e40af" stopOpacity="0.7" />
                            <stop offset="50%" stopColor="#1e3a8a" stopOpacity="0.8" />
                            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.7" />
                        </linearGradient>
                    </defs>

                    {/* First Wave Layer - No animation */}
                    <path
                        d="M1200,120L1080,112C960,104,720,88,480,96C240,104,80,136,40,152L0,168V0H40C80,0,240,0,480,0C720,0,960,0,1080,0H1200V120Z"
                        fill="url(#waveGradient1)"
                    />

                    {/* Second Wave Layer - No animation */}
                    <path
                        d="M1200,120L1080,104C960,88,720,56,480,48C240,40,80,56,40,64L0,72V0H40C80,0,240,0,480,0C720,0,960,0,1080,0H1200V120Z"
                        fill="url(#waveGradient2)"
                    />
                </svg>
            </div>

            {/* Footer Content */}
            <div className="relative z-10 pt-20">
                {/* Main Footer Content */}
                <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-12">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">

                        {/* School Info */}
                        <div className="lg:col-span-2">
                            <div className="mb-6">
                                <h3 className="text-2xl font-bold mb-4">
                                    <span className="text-primary">
                                        {school.name}
                                    </span>
                                </h3>
                                <p className="text-gray-600 leading-relaxed mb-4">
                                    A premier educational institution committed to excellence in academics, character building, and holistic development of young minds since 2007.
                                </p>
                                <div className="space-y-2 text-sm text-gray-600">
                                    <p className="flex items-center gap-2">
                                        <svg className="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                                        </svg>
                                        {school.address}
                                    </p>
                                    <p className="flex items-center gap-2">
                                        <svg className="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
                                            <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                                        </svg>
                                        {school.phone}
                                    </p>
                                    <p className="flex items-center gap-2">
                                        <svg className="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
                                            <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                                            <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                                        </svg>
                                        {school.email}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Quick Links */}
                        <div>
                            <h4 className="text-lg font-bold text-gray-900 mb-4">Quick Links</h4>
                            <ul className="space-y-2">
                                {quickLinks.map((link) => (
                                    <li key={link.name}>
                                        <Link
                                            to={link.href}
                                            className="text-gray-600 hover:text-primary transition-colors duration-300 text-sm"
                                        >
                                            {link.name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Important Links */}
                        <div>
                            <h4 className="text-lg font-bold text-gray-900 mb-4">Important</h4>
                            <ul className="space-y-2">
                                {importantLinks.map((link) => (
                                    <li key={link.name}>
                                        <Link
                                            to={link.href}
                                            className="text-gray-600 hover:text-primary transition-colors duration-300 text-sm"
                                        >
                                            {link.name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {/* Social Media & Newsletter */}
                    <div className="border-t border-gray-200 pt-8 mt-8">
                        <div className="flex flex-col md:flex-row justify-between items-center gap-6">

                            {/* Social Media */}
                            <div className="flex items-center gap-4">
                                <span className="text-gray-600 text-sm font-medium">Follow Us:</span>
                                <div className="flex gap-3">
                                    {[
                                        { name: 'Facebook', icon: 'M18.77 7.46H15.5v-1.9c0-.9.6-1.1 1-1.1h2.2V2.5h-3c-2.8 0-4.7 2.1-4.7 5.1v1.8h-2.2v2.4h2.2v6.7h3.3v-6.7h2.7l.5-2.4z' },
                                        { name: 'Instagram', icon: 'M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.3 1 .4 2.2.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .3-2.2.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.3-1-.4-2.2-.1-1.3-.1-1.7-.1-4.9s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.3 2.2-.4 1.3-.1 1.7-.1 4.9-.1zm0-2.2C8.7 0 8.3 0 7 .1 5.8.2 4.9.4 4.1.7c-.8.3-1.5.7-2.2 1.4C1.2 2.8.8 3.5.5 4.3.2 5.1 0 6 .1 7.3 0 8.6 0 9 0 12.2s0 3.6.1 4.9c.1 1.3.3 2.2.6 3 .3.8.7 1.5 1.4 2.2.7.7 1.4 1.1 2.2 1.4.8.3 1.7.5 3 .6 1.3.1 1.7.1 4.9.1s3.6 0 4.9-.1c1.3-.1 2.2-.3 3-.6.8-.3 1.5-.7 2.2-1.4.7-.7 1.1-1.4 1.4-2.2.3-.8.5-1.7.6-3 .1-1.3.1-1.7.1-4.9s0-3.6-.1-4.9c-.1-1.3-.3-2.2-.6-3-.3-.8-.7-1.5-1.4-2.2C20.5 1.4 19.8 1 19 .7c-.8-.3-1.7-.5-3-.6C14.7 0 14.3 0 12 0z' },
                                        { name: 'YouTube', icon: 'M19.6 7.2c-.2-1.4-1.1-2.5-2.4-2.7C15.4 4.2 12 4.2 12 4.2s-3.4 0-5.2.3c-1.3.2-2.2 1.3-2.4 2.7C4.2 9 4.2 12 4.2 12s0 3 .2 4.8c.2 1.4 1.1 2.5 2.4 2.7 1.8.3 5.2.3 5.2.3s3.4 0 5.2-.3c1.3-.2 2.2-1.3 2.4-2.7.2-1.8.2-4.8.2-4.8s0-3-.2-4.8zM10.8 15.4V8.6l4.1 3.4-4.1 3.4z' }
                                    ].map((social) => (
                                        <a
                                            key={social.name}
                                            href="#"
                                            className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white hover:scale-110 transition-transform duration-300"
                                            aria-label={social.name}
                                        >
                                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                                <path d={social.icon} />
                                            </svg>
                                        </a>
                                    ))}
                                </div>
                            </div>

                            {/* Newsletter */}
                            <div className="flex items-center gap-3">
                                <span className="text-gray-600 text-sm font-medium">Stay Updated:</span>
                                <div className="flex gap-2">
                                    <input
                                        type="email"
                                        placeholder={newsletter.placeholder}
                                        className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                                    />
                                    <button className="px-4 py-2 bg-primary text-white font-medium rounded-lg hover:shadow-lg transition-all duration-300 text-sm">
                                        Subscribe
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Copyright */}
                    <div className="border-t border-gray-200 pt-6 mt-6 text-center">
                        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                            <p className="text-gray-600 text-sm">
                                © 2025 St. Vincent Pallotti Korba. All rights reserved.
                            </p>
                            <div className="flex items-center gap-6 text-xs text-gray-500">
                                <span>Affiliated to C.B.S.E., New Delhi</span>
                                <span>•</span>
                                <span>Affiliation NO.: 3330106</span>
                                <span>•</span>
                                <span>School Code: 15244</span>
                            </div>
                            <div className="flex gap-4">
                                <Link to="/" className="text-gray-500 hover:text-primary text-xs transition-colors duration-300">
                                    Privacy Policy
                                </Link>
                                <Link to="/" className="text-gray-500 hover:text-primary text-xs transition-colors duration-300">
                                    Terms of Service
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    )
}

export { Footer }
export default Footer