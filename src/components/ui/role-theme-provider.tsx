import { roleThemes, type UserRole } from '@/types/theme';
import { createContext, useContext, useEffect, type ReactNode } from 'react';

interface RoleThemeContextValue {
  role: UserRole;
  accentColor: string;
  themeName: string;
}

const RoleThemeContext = createContext<RoleThemeContextValue | undefined>(undefined);

interface RoleThemeProviderProps {
  role: UserRole;
  children: ReactNode;
}

export function RoleThemeProvider({ role, children }: RoleThemeProviderProps) {
  const theme = roleThemes[role];

  useEffect(() => {
    // Apply accent color as CSS variable
    document.documentElement.style.setProperty('--role-accent', theme.accent);
  }, [theme.accent]);

  const value: RoleThemeContextValue = {
    role,
    accentColor: theme.accent,
    themeName: theme.name,
  };

  return <RoleThemeContext.Provider value={value}>{children}</RoleThemeContext.Provider>;
}

export function useRoleTheme() {
  const context = useContext(RoleThemeContext);
  if (!context) {
    throw new Error('useRoleTheme must be used within RoleThemeProvider');
  }
  return context;
}

interface RoleAccentProps {
  children: ReactNode;
  className?: string;
}

/**
 * Component that applies role accent color to its children
 */
export function RoleAccent({ children, className = '' }: RoleAccentProps) {
  const { accentColor } = useRoleTheme();

  return (
    <div className={className} style={{ color: accentColor }}>
      {children}
    </div>
  );
}
