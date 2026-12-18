import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { navLinks as defaultNavLinks, site as defaultSite } from '../data/site';

const SiteDataContext = createContext({
  settings: { ...defaultSite, navLinks: defaultNavLinks },
  loading: false,
});

export function SiteDataProvider({ children }) {
  const [settings, setSettings] = useState({ ...defaultSite, navLinks: defaultNavLinks });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/api/public/settings')
      .then((res) => {
        if (active && res.data?.settings) {
          setSettings((prev) => ({
            ...prev,
            ...res.data.settings,
            navLinks: res.data.settings.navLinks?.length ? res.data.settings.navLinks : prev.navLinks,
          }));
        }
      })
      .catch(() => {
        // Keep default fallback settings if API is unreachable
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SiteDataContext.Provider value={{ settings, loading }}>
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData() {
  return useContext(SiteDataContext);
}
