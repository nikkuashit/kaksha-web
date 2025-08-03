import translate from 'google-translate-api-x'

interface TranslationCache {
  [key: string]: {
    [targetLang: string]: string
  }
}

class TranslationService {
  private cache: TranslationCache = {}
  
  async translateText(text: string, targetLang: string, sourceLang: string = 'en'): Promise<string> {
    // Return original text if source and target are the same
    if (sourceLang === targetLang) {
      return text
    }
    
    // Check cache first
    const cacheKey = `${sourceLang}:${text}`
    if (this.cache[cacheKey]?.[targetLang]) {
      return this.cache[cacheKey][targetLang]
    }
    
    try {
      // Use google-translate-api-x for free translation
      const result = await translate(text, { from: sourceLang, to: targetLang })
      
      // Cache the result
      if (!this.cache[cacheKey]) {
        this.cache[cacheKey] = {}
      }
      this.cache[cacheKey][targetLang] = result.text
      
      return result.text
    } catch (error) {
      console.error('Translation error:', error)
      // Return original text if translation fails
      return text
    }
  }
  
  async translateObject(obj: any, targetLang: string, sourceLang: string = 'en'): Promise<any> {
    if (typeof obj === 'string') {
      return this.translateText(obj, targetLang, sourceLang)
    }
    
    if (Array.isArray(obj)) {
      return Promise.all(obj.map(item => this.translateObject(item, targetLang, sourceLang)))
    }
    
    if (typeof obj === 'object' && obj !== null) {
      const translatedObj: any = {}
      
      for (const key in obj) {
        // Skip certain keys that shouldn't be translated
        if (['id', 'slug', 'url', 'href', 'email', 'phone', 'icon', 'imageUrl', 'image'].includes(key)) {
          translatedObj[key] = obj[key]
        } else {
          translatedObj[key] = await this.translateObject(obj[key], targetLang, sourceLang)
        }
      }
      
      return translatedObj
    }
    
    // Return as-is for other types (numbers, booleans, etc.)
    return obj
  }
  
  // Method to translate school data
  async translateSchoolData(schoolData: any, targetLang: string): Promise<any> {
    if (targetLang === 'en') {
      return schoolData // No translation needed for English
    }
    
    try {
      // Create a deep copy to avoid mutating original data
      const translatedData = JSON.parse(JSON.stringify(schoolData))
      
      // Translate navigation
      if (translatedData.config?.navigation?.menu) {
        translatedData.config.navigation.menu = await Promise.all(
          translatedData.config.navigation.menu.map(async (item: any) => ({
            ...item,
            title: await this.translateText(item.title, targetLang),
            description: item.description ? await this.translateText(item.description, targetLang) : undefined
          }))
        )
      }
      
      // Translate sections
      if (translatedData.sections) {
        translatedData.sections = await Promise.all(
          translatedData.sections.map(async (section: any) => {
            const translatedSection = { ...section }
            
            // Translate title and subtitle
            if (section.title) {
              translatedSection.title = await this.translateText(section.title, targetLang)
            }
            if (section.subtitle) {
              translatedSection.subtitle = await this.translateText(section.subtitle, targetLang)
            }
            
            // Translate content based on section type
            if (section.content) {
              translatedSection.content = await this.translateSectionContent(section.type, section.content, targetLang)
            }
            
            return translatedSection
          })
        )
      }
      
      return translatedData
    } catch (error) {
      console.error('Error translating school data:', error)
      return schoolData // Return original data if translation fails
    }
  }
  
  private async translateSectionContent(sectionType: string, content: any, targetLang: string): Promise<any> {
    switch (sectionType) {
      case 'about':
        return {
          ...content,
          title: await this.translateText(content.title, targetLang),
          content: await this.translateText(content.content, targetLang),
          highlights: await Promise.all(
            (content.highlights || []).map((h: string) => this.translateText(h, targetLang))
          )
        }
        
      case 'news':
        return {
          ...content,
          items: await Promise.all(
            (content.items || []).map(async (item: any) => ({
              ...item,
              title: await this.translateText(item.title, targetLang),
              description: await this.translateText(item.description, targetLang)
            }))
          ),
          filters: await Promise.all(
            (content.filters || []).map((f: string) => this.translateText(f, targetLang))
          )
        }
        
      case 'principal':
        return {
          ...content,
          message: await this.translateText(content.message, targetLang),
          designation: await this.translateText(content.designation, targetLang)
        }
        
      case 'courses':
        return await Promise.all(
          (content || []).map(async (course: any) => ({
            ...course,
            title: await this.translateText(course.title, targetLang),
            description: await this.translateText(course.description, targetLang),
            level: course.level ? await this.translateText(course.level, targetLang) : undefined,
            syllabus: course.syllabus ? await Promise.all(
              course.syllabus.map((s: string) => this.translateText(s, targetLang))
            ) : undefined
          }))
        )
        
      case 'events':
        return await Promise.all(
          (content || []).map(async (event: any) => ({
            ...event,
            title: await this.translateText(event.title, targetLang),
            description: await this.translateText(event.description, targetLang),
            location: event.location ? await this.translateText(event.location, targetLang) : undefined
          }))
        )
        
      case 'gallery':
        return {
          ...content,
          images: await Promise.all(
            (content.images || []).map(async (img: any) => ({
              ...img,
              caption: img.caption ? await this.translateText(img.caption, targetLang) : undefined
            }))
          ),
          categories: await Promise.all(
            (content.categories || []).map((c: string) => this.translateText(c, targetLang))
          )
        }
        
      default:
        return content
    }
  }
}

export const translationService = new TranslationService()