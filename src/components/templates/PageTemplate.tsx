import { SchoolData, MenuItem } from "../../types/school.types";
import { SchoolHeader } from "../molecules/SchoolHeader";
import { SchoolMenu } from "../molecules/SchoolMenu";
import { DynamicSectionRenderer } from "../organisms/DynamicSectionRenderer";
import { Footer } from "../layout/Footer";

interface PageTemplateProps {
  data: SchoolData;
  menuItem: MenuItem;
  currentSlug: string;
}

export function PageTemplate({
  data,
  menuItem,
  currentSlug,
}: PageTemplateProps) {
  // Get sections that belong to this menu item
  const pageSections =
    data.sections
      ?.filter(
        (section) => section.menuItemId === menuItem.id && section.enabled
      )
      .sort((a, b) => a.order - b.order) || [];

  return (
    <div className="relative min-h-screen bg-background">
      {/* Header and Menu blocks */}
      <SchoolHeader
        schoolName={data.config.name || "St. Vincent Pallotti School"}
        affiliationInfo="Korba (Chhattisgarh), Affiliated to CBSE, New Delhi (No. 3330106), School Code: 15244"
      />

      <SchoolMenu
        navigation={data.config.navigation}
        currentSlug={currentSlug}
      />

      {/* Main Content with smooth transition */}
      <div className="relative -mt-12 pt-12 bg-background">
        <div className="layout-container flex h-full grow flex-col">
          <div className="px-4 sm:px-10 lg:px-40 flex flex-1 justify-center py-8">
            <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
              {/* Page Header */}
              <div className="text-center mb-12">
                <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                  {menuItem.title}
                </h1>
                {menuItem.description && (
                  <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                    {menuItem.description}
                  </p>
                )}
              </div>

              {/* Page Sections */}
              {pageSections.length > 0 ? (
                <div className="space-y-8">
                  {pageSections.map((section) => (
                    <DynamicSectionRenderer
                      key={section.id}
                      section={section}
                    />
                  ))}
                </div>
              ) : (
                <div className="py-12">
                  <div className="bg-card rounded-lg p-8 shadow-sm border border-border text-center">
                    <h2 className="text-2xl font-semibold text-card-foreground mb-4">
                      Coming Soon
                    </h2>
                    <p className="text-muted-foreground">
                      This page is under construction. Please check back later
                      for updates.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
