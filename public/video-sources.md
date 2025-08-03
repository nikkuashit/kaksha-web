# Video Sources for Background

The navigation component is configured to use video backgrounds. You can replace the video by:

1. **Using a local video file:**
   - Place your video file in the `public/videos/` folder
   - Update the src in DynamicNavigation.tsx to: `/videos/your-video.mp4`

2. **Current video sources (from CDN):**
   - Primary: Students walking in school hallway
   - Fallback: Students in classroom

3. **Recommended video specifications:**
   - Format: MP4 (H.264)
   - Resolution: 1920x1080 (1080p) or higher
   - Duration: 10-30 seconds (for smooth looping)
   - File size: Keep under 10MB for faster loading
   - Content: School campus, students, classrooms, activities

4. **Free school video resources:**
   - Coverr.co (current source)
   - Pexels.com
   - Pixabay.com
   - Videvo.net

5. **To use your own school video:**
   ```html
   <video autoPlay muted loop playsInline className="...">
     <source src="/videos/school-tour.mp4" type="video/mp4" />
   </video>
   ```