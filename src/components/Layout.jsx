import StudioSidebar from './StudioSidebar';
import StudioNavbar from './studio/StudioNavbar';
import StudioFooter from './studio/StudioFooter';
import '../styles/Studio.css';
import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import LuxeNavbar from './LuxeNavbar';
import LuxeFooter from './LuxeFooter';
import TerracottaNavbar from './TerracottaNavbar';
import TerracottaFooter from './TerracottaFooter';
import MistNavbar from './MistNavbar';
import MistFooter from './MistFooter';
import LedgerNavbar from './LedgerNavbar';
import LedgerFooter from './LedgerFooter';
import BrutalistSidebar from './BrutalistSidebar';
import LuxeSidebar from './LuxeSidebar';
import TerracottaSidebar from './TerracottaSidebar';
import MistSidebar from './MistSidebar';
import LedgerSidebar from './LedgerSidebar';
import OrbitSidebar from './OrbitSidebar';
import OrbitNavbar from './OrbitNavbar';
import OrbitFooter from './OrbitFooter';
import { useOrbitPalette } from './orbit';
import KnitSidebar from './KnitSidebar';
import KnitNavbar from './KnitNavbar';
import KnitFooter from './KnitFooter';
import { useKnitTextures } from './knit';
import '../styles/Knit.css';
import KilimSidebar from './KilimSidebar';
import KilimNavbar from './KilimNavbar';
import KilimFooter from './KilimFooter';
import { useKilimTextures } from './kilim';
import '../styles/Kilim.css';
import BlissSidebar from './BlissSidebar';
import BlissNavbar from './BlissNavbar';
import BlissFooter from './BlissFooter';
import BlissTaskbar from './BlissTaskbar';
import { BlissWallpaper } from './bliss';
import '../styles/Bliss.css';
import { useAnimation } from '../context/AnimationContext';
import '../styles/Orbit.css';
import '../styles/Ledger.css';
import { useLocation } from 'react-router-dom';
import Search from './Search';
import CommandPalette from './CommandPalette';
import { useCommandPalette } from '../context/CommandPaletteContext';
import { useVisualSettings } from '../context/VisualSettingsContext';
import DigitalFlowers from './DigitalFlowers';
import DigitalLeaves from './DigitalLeaves';
import NaturalRain from './NaturalRain';
import FalloutOverlay from './FalloutOverlay';
import SidePanel from './SidePanel';
import Banner from './Banner';
import SyntaxSprite from './SyntaxSprite';
import { useProjects } from '../utils/projectParser';

const Layout = ({
  children,
  toggleModal,
  isSearchVisible,
  toggleSearch,
  openGenericModal,
  toggleDigitalRain,
  toggleBSOD,
}) => {
  const { isPaletteOpen, setIsPaletteOpen } = useCommandPalette();
  useOrbitPalette();
  const { reduceMotion } = useAnimation();
  const {
    isGarden,
    isAutumn,
    isRain,
    isSidebarOpen,
    toggleSidebar,
    isAppFullscreen,
    fezcodexTheme,
  } = useVisualSettings();
  useKnitTextures(fezcodexTheme === 'knit');
  useKilimTextures(fezcodexTheme === 'kilim');
  const location = useLocation();
  const { projects } = useProjects();

  // Check if we are on the about page or graph page to conditionally render layout elements
  const isTheVaguePage = location.pathname.startsWith('/the-vague');
  const isAboutPage = location.pathname.startsWith('/about');
  // These themes keep their sidebar on their own About view.
  const isOrbitAboutPage =
    ['studio', 'orbit', 'knit', 'bliss', 'kilim'].includes(fezcodexTheme) &&
    ['/about', '/about/'].includes(location.pathname);
  const isGraphPage = location.pathname.startsWith('/graph');
  const isTerminalPage = location.pathname.startsWith('/terminal');
  // From Serfs and Frauds is a full-screen app of its own: no site chrome.
  const isStoriesPage =
    location.pathname === '/stories' ||
    location.pathname.startsWith('/stories/');

  // Check for special project styles that require hiding the default layout
  const projectSlug = location.pathname.startsWith('/projects/')
    ? location.pathname.split('/')[2]
    : null;
  const isImmersiveShowcase = [
    'clockt',
    'tarman',
    'osxos',
    'gitland',
    'sir-word-a-lot',
    'lounge',
    'hammeros',
    'beetle',
    'binder',
    'whdm',
    'tug',
    'texticle',
    'sunroom',
    'stagecraft',
    'xboard',
    'piml.net',
    'open-desktop-app',
  ].includes(projectSlug);
  const project = projectSlug
    ? projects.find((p) => p.slug === projectSlug)
    : null;

  const projectStyle = project?.style || 'default';
  const isSpecialProject =
    isImmersiveShowcase ||
    projectStyle === 'stylish' ||
    projectStyle === 'editorial' ||
    projectStyle === 'minimal-modern' ||
    projectStyle === 'museum' ||
    projectStyle === 'landscape' ||
    projectStyle === 'ruby' ||
    projectStyle === 'neon-slideshow' ||
    projectStyle === 'bento' ||
    projectStyle === 'atlas' ||
    projectStyle === 'hifi' ||
    [
      'eaves',
      'panes',
      'graph',
      'filmstrip',
      'shelf',
      'document',
      'page',
      'gallery',
      'bentos',
      'flow',
      'capsules',
    ].includes(projectStyle);
  // Check if we are inside a specific app (but not the apps listing page)
  const isAppDetail =
    location.pathname.startsWith('/apps/') && location.pathname !== '/apps/';
  const isDemystifyPage = location.pathname.startsWith('/demystify');
  const isColophonPage = location.pathname.startsWith('/colophon');
  const isWordupPage =
    location.pathname === '/wordup' || location.pathname.startsWith('/wordup/');
  const isAwardsPage =
    location.pathname === '/awards' || location.pathname.startsWith('/awards/');
  const hideLayout =
    (isAboutPage && !isOrbitAboutPage) ||
    isGraphPage ||
    isSpecialProject ||
    isTheVaguePage ||
    isTerminalPage ||
    isDemystifyPage ||
    isColophonPage ||
    isWordupPage ||
    isStoriesPage ||
    isAwardsPage ||
    (isAppDetail && isAppFullscreen);

  // The stories app and the awards are rendered bare, outside the theme frame,
  // so no theme's descendant rules (fonts, scrollbars, motion switches) reach
  // into them.
  const isBarePage = isStoriesPage || isAwardsPage;
  const mainContent = isBarePage ? (
    children
  ) : (
    <div
      className={`${
        fezcodexTheme === 'studio'
          ? `std-appframe ${reduceMotion ? 'std-still' : ''}`
          : fezcodexTheme === 'luxe'
          ? 'bg-[#F5F5F0]'
          : fezcodexTheme === 'terracotta'
            ? 'bg-[#F3ECE0]'
            : fezcodexTheme === 'mist'
              ? 'bg-[#EEF2F1]'
              : fezcodexTheme === 'ledger'
                ? 'ldg-appframe'
                : fezcodexTheme === 'orbit'
                  ? `orb-appframe ${reduceMotion ? 'orb-reduce-motion' : ''}`
                  : fezcodexTheme === 'knit'
                    ? 'knt-appframe'
                    : fezcodexTheme === 'kilim'
                    ? 'klm-appframe'
                    : fezcodexTheme === 'bliss'
                      ? 'bl-appframe'
                      : 'bg-[#050505]'
      } min-h-screen font-sans flex`}
    >
      {fezcodexTheme === 'bliss' && !hideLayout && <BlissWallpaper />}
      {!hideLayout &&
        (fezcodexTheme === 'luxe' ? (
          <LuxeSidebar
            isOpen={isSidebarOpen}
            toggleSidebar={toggleSidebar}
            toggleModal={toggleModal}
            setIsPaletteOpen={setIsPaletteOpen}
          />
        ) : fezcodexTheme === 'terracotta' ? (
          <TerracottaSidebar
            isOpen={isSidebarOpen}
            toggleSidebar={toggleSidebar}
            toggleModal={toggleModal}
            setIsPaletteOpen={setIsPaletteOpen}
          />
        ) : fezcodexTheme === 'mist' ? (
          <MistSidebar
            isOpen={isSidebarOpen}
            toggleSidebar={toggleSidebar}
            toggleModal={toggleModal}
            setIsPaletteOpen={setIsPaletteOpen}
          />
        ) : fezcodexTheme === 'ledger' ? (
          <LedgerSidebar
            isOpen={isSidebarOpen}
            toggleSidebar={toggleSidebar}
            toggleModal={toggleModal}
            setIsPaletteOpen={setIsPaletteOpen}
          />
        ) : fezcodexTheme === 'bliss' ? (
          <BlissSidebar
            isOpen={isSidebarOpen}
            toggleSidebar={toggleSidebar}
            toggleModal={toggleModal}
            setIsPaletteOpen={setIsPaletteOpen}
          />
        ) : fezcodexTheme === 'kilim' ? (
          <KilimSidebar
            isOpen={isSidebarOpen}
            toggleSidebar={toggleSidebar}
            toggleModal={toggleModal}
            setIsPaletteOpen={setIsPaletteOpen}
          />
        ) : fezcodexTheme === 'knit' ? (
          <KnitSidebar
            isOpen={isSidebarOpen}
            toggleSidebar={toggleSidebar}
            toggleModal={toggleModal}
            setIsPaletteOpen={setIsPaletteOpen}
          />
        ) : fezcodexTheme === 'studio' ? (
          <StudioSidebar
            isOpen={isSidebarOpen}
            toggleSidebar={toggleSidebar}
            toggleModal={toggleModal}
            setIsPaletteOpen={setIsPaletteOpen}
          />
          ) : fezcodexTheme === 'orbit' ? (
          <OrbitSidebar
            isOpen={isSidebarOpen}
            toggleSidebar={toggleSidebar}
            toggleModal={toggleModal}
            setIsPaletteOpen={setIsPaletteOpen}
          />
        ) : (
          <BrutalistSidebar
            isOpen={isSidebarOpen}
            toggleSidebar={toggleSidebar}
            toggleModal={toggleModal}
            setIsPaletteOpen={setIsPaletteOpen}
          />
        ))}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${isSidebarOpen && !hideLayout ? (fezcodexTheme === 'studio' ? 'std-content-open' : fezcodexTheme === 'orbit' ? 'orb-content-open' : fezcodexTheme === 'knit' ? 'knt-content-open' : fezcodexTheme === 'kilim' ? 'klm-content-open' : fezcodexTheme === 'bliss' ? 'bl-content-open' : 'md:ml-72') : 'md:ml-0'}`}
      >
        {!hideLayout &&
          (fezcodexTheme === 'terracotta' ? (
            <TerracottaNavbar
              toggleSidebar={toggleSidebar}
              isSidebarOpen={isSidebarOpen}
              isSearchVisible={isSearchVisible}
              toggleSearch={toggleSearch}
            />
          ) : fezcodexTheme === 'luxe' ? (
            <LuxeNavbar
              toggleSidebar={toggleSidebar}
              isSidebarOpen={isSidebarOpen}
              isSearchVisible={isSearchVisible}
              toggleSearch={toggleSearch}
            />
          ) : fezcodexTheme === 'mist' ? (
            <MistNavbar
              toggleSidebar={toggleSidebar}
              isSidebarOpen={isSidebarOpen}
              isSearchVisible={isSearchVisible}
              toggleSearch={toggleSearch}
            />
          ) : fezcodexTheme === 'ledger' ? (
            <LedgerNavbar
              toggleSidebar={toggleSidebar}
              isSidebarOpen={isSidebarOpen}
              isSearchVisible={isSearchVisible}
              toggleSearch={toggleSearch}
            />
          ) : fezcodexTheme === 'bliss' ? (
            <BlissNavbar
              toggleSidebar={toggleSidebar}
              isSidebarOpen={isSidebarOpen}
              isSearchVisible={isSearchVisible}
              toggleSearch={toggleSearch}
            />
          ) : fezcodexTheme === 'kilim' ? (
            <KilimNavbar
              toggleSidebar={toggleSidebar}
              isSidebarOpen={isSidebarOpen}
              isSearchVisible={isSearchVisible}
              toggleSearch={toggleSearch}
            />
          ) : fezcodexTheme === 'knit' ? (
            <KnitNavbar
              toggleSidebar={toggleSidebar}
              isSidebarOpen={isSidebarOpen}
              isSearchVisible={isSearchVisible}
              toggleSearch={toggleSearch}
            />
          ) : fezcodexTheme === 'studio' ? (
            <StudioNavbar
              toggleSidebar={toggleSidebar}
              isSidebarOpen={isSidebarOpen}
              isSearchVisible={isSearchVisible}
              toggleSearch={toggleSearch}
            />
          ) : fezcodexTheme === 'orbit' ? (
            <OrbitNavbar
              toggleSidebar={toggleSidebar}
              isSidebarOpen={isSidebarOpen}
              isSearchVisible={isSearchVisible}
              toggleSearch={toggleSearch}
            />
          ) : (
            <Navbar
              toggleSidebar={toggleSidebar}
              isSidebarOpen={isSidebarOpen}
              isSearchVisible={isSearchVisible}
              toggleSearch={toggleSearch}
            />
          ))}
        {!hideLayout && isSearchVisible && (
          <Search isVisible={isSearchVisible} toggleSearch={toggleSearch} />
        )}
        <main className="flex-grow">{children}</main>
        {!hideLayout &&
          location.pathname !== '/projects' &&
          location.pathname !== '/blog' &&
          !location.pathname.startsWith('/blog/series') &&
          location.pathname !== '/commands' &&
          (fezcodexTheme === 'terracotta' ? (
            <TerracottaFooter />
          ) : fezcodexTheme === 'luxe' ? (
            <LuxeFooter />
          ) : fezcodexTheme === 'mist' ? (
            <MistFooter />
          ) : fezcodexTheme === 'ledger' ? (
            <LedgerFooter />
          ) : fezcodexTheme === 'bliss' ? (
            <BlissFooter />
          ) : fezcodexTheme === 'kilim' ? (
            <KilimFooter />
          ) : fezcodexTheme === 'knit' ? (
            <KnitFooter />
          ) : fezcodexTheme === 'studio' ? (
            <StudioFooter />
          ) : fezcodexTheme === 'orbit' ? (
            <OrbitFooter />
          ) : (
            <Footer />
          ))}
      </div>
      {fezcodexTheme === 'bliss' && !hideLayout && (
        <BlissTaskbar toggleSearch={toggleSearch} />
      )}
    </div>
  );

  return (
    <>
      {!isImmersiveShowcase &&
        !isWordupPage &&
        !isGraphPage &&
        !isBarePage && <Banner />}
      {!isBarePage && <FalloutOverlay />}
      {isGarden && !hideLayout && <DigitalFlowers />}
      {isAutumn && !hideLayout && <DigitalLeaves />}
      {isRain && !hideLayout && <NaturalRain />}
      <CommandPalette
        isOpen={isPaletteOpen}
        setIsOpen={setIsPaletteOpen}
        openGenericModal={openGenericModal}
        toggleDigitalRain={toggleDigitalRain}
        toggleBSOD={toggleBSOD}
      />
      {!hideLayout && <SidePanel />}
      {mainContent}
      {!isImmersiveShowcase &&
        !isWordupPage &&
        !isGraphPage &&
        !isBarePage && <SyntaxSprite />}
    </>
  );
};

export default Layout;
