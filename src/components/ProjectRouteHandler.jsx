import React, { lazy, Suspense } from 'react';
import { useParams } from 'react-router-dom';
import { useProjects } from '../utils/projectParser';
import { useVisualSettings } from '../context/VisualSettingsContext';
import Loading from './Loading';

const StudioProjectDetailPage = lazy(
  () => import('../pages/studio-views/StudioProjectDetailPage'),
);
const ProjectPage = lazy(() => import('../pages/ProjectPage'));
const StylishProjectDetailsPage = lazy(
  () => import('../pages/project-pages/StylishProjectDetailsPage'),
);
const EditorialProjectDetailsPage = lazy(
  () => import('../pages/project-pages/EditorialProjectDetailsPage'),
);
const MinimalModernProjectPage = lazy(
  () => import('../pages/project-pages/MinimalModernProjectPage'),
);
const MuseumProjectPage = lazy(
  () => import('../pages/project-pages/MuseumProjectPage'),
);
const LuxeProjectDetailPage = lazy(
  () => import('../pages/luxe-views/LuxeProjectDetailPage'),
);
const BentoProjectPage = lazy(
  () => import('../pages/project-pages/BentoProjectPage'),
);
const LandscapeProjectPage = lazy(
  () => import('../pages/project-pages/LandscapeProjectPage'),
);
const RubyProjectPage = lazy(
  () => import('../pages/project-pages/RubyProjectPage'),
);
const NeonSlideshowProjectPage = lazy(
  () => import('../pages/project-pages/NeonSlideshowProjectPage'),
);
const AtlasProjectPage = lazy(
  () => import('../pages/project-pages/AtlasProjectPage'),
);
const HifiProjectPage = lazy(
  () => import('../pages/project-pages/HifiProjectPage'),
);
const EavesProjectPage = lazy(
  () => import('../pages/project-pages/EavesProjectPage'),
);
const PanesProjectPage = lazy(
  () => import('../pages/project-pages/PanesProjectPage'),
);
const GraphProjectPage = lazy(
  () => import('../pages/project-pages/GraphProjectPage'),
);
const FilmstripProjectPage = lazy(
  () => import('../pages/project-pages/FilmstripProjectPage'),
);
const ShelfProjectPage = lazy(
  () => import('../pages/project-pages/ShelfProjectPage'),
);
const DocumentProjectPage = lazy(
  () => import('../pages/project-pages/DocumentProjectPage'),
);
const PageProjectPage = lazy(
  () => import('../pages/project-pages/PageProjectPage'),
);
const GalleryProjectPage = lazy(
  () => import('../pages/project-pages/GalleryProjectPage'),
);
const BentosProjectPage = lazy(
  () => import('../pages/project-pages/BentosProjectPage'),
);
const FlowProjectPage = lazy(
  () => import('../pages/project-pages/FlowProjectPage'),
);
const CapsulesProjectPage = lazy(
  () => import('../pages/project-pages/CapsulesProjectPage'),
);
const TarmanProjectPage = lazy(
  () => import('../pages/project-pages/TarmanProjectPage'),
);
const OsxosProjectPage = lazy(
  () => import('../pages/project-pages/OsxosProjectPage'),
);
const GitlandProjectPage = lazy(
  () => import('../pages/project-pages/GitlandProjectPage'),
);
const SirWordALotProjectPage = lazy(
  () => import('../pages/project-pages/SirWordALotProjectPage'),
);
const LoungeProjectPage = lazy(
  () => import('../pages/project-pages/LoungeProjectPage'),
);
const HammerOsProjectPage = lazy(
  () => import('../pages/project-pages/HammerOsProjectPage'),
);
const BeetleProjectPage = lazy(
  () => import('../pages/project-pages/BeetleProjectPage'),
);
const WhdmProjectPage = lazy(
  () => import('../pages/project-pages/WhdmProjectPage'),
);
const BinderProjectPage = lazy(
  () => import('../pages/project-pages/BinderProjectPage'),
);
const TugProjectPage = lazy(
  () => import('../pages/project-pages/TugProjectPage'),
);
const TexticleProjectPage = lazy(
  () => import('../pages/project-pages/TexticleProjectPage'),
);
const SunroomProjectPage = lazy(
  () => import('../pages/project-pages/SunroomProjectPage'),
);
const StagecraftProjectPage = lazy(
  () => import('../pages/project-pages/StagecraftProjectPage'),
);
const XboardProjectPage = lazy(
  () => import('../pages/project-pages/XboardProjectPage'),
);
const PimlNetProjectPage = lazy(
  () => import('../pages/project-pages/PimlNetProjectPage'),
);
const OpenDesktopAppProjectPage = lazy(
  () => import('../pages/project-pages/OpenDesktopAppProjectPage'),
);

const ProjectRouteHandler = () => {
  const { slug } = useParams();
  const { projects, loading } = useProjects();
  const { fezcodexTheme } = useVisualSettings();

  if (loading) return <Loading />;

  const project = projects.find((p) => p.slug === slug);

  if (!project) {
    return (
      <Suspense fallback={<Loading />}>
        <ProjectPage />
      </Suspense>
    );
  }

  // Handle different project styles first
  const projectStyle = project.style || 'default';

  if (projectStyle === 'stylish') {
    return (
      <Suspense fallback={<Loading />}>
        <StylishProjectDetailsPage />
      </Suspense>
    );
  }

  if (projectStyle === 'editorial') {
    return (
      <Suspense fallback={<Loading />}>
        <EditorialProjectDetailsPage />
      </Suspense>
    );
  }

  if (projectStyle === 'minimal-modern') {
    return (
      <Suspense fallback={<Loading />}>
        <MinimalModernProjectPage />
      </Suspense>
    );
  }

  if (projectStyle === 'museum') {
    return (
      <Suspense fallback={<Loading />}>
        <MuseumProjectPage />
      </Suspense>
    );
  }

  if (projectStyle === 'bento') {
    return (
      <Suspense fallback={<Loading />}>
        <BentoProjectPage />
      </Suspense>
    );
  }

  if (projectStyle === 'landscape') {
    return (
      <Suspense fallback={<Loading />}>
        <LandscapeProjectPage />
      </Suspense>
    );
  }

  if (projectStyle === 'ruby') {
    return (
      <Suspense fallback={<Loading />}>
        <RubyProjectPage />
      </Suspense>
    );
  }

  if (projectStyle === 'neon-slideshow') {
    return (
      <Suspense fallback={<Loading />}>
        <NeonSlideshowProjectPage />
      </Suspense>
    );
  }

  if (projectStyle === 'atlas') {
    return (
      <Suspense fallback={<Loading />}>
        <AtlasProjectPage />
      </Suspense>
    );
  }

  if (projectStyle === 'hifi') {
    return (
      <Suspense fallback={<Loading />}>
        <HifiProjectPage />
      </Suspense>
    );
  }

  const APP_STYLES = {
    tarman: TarmanProjectPage,
    osxos: OsxosProjectPage,
    gitland: GitlandProjectPage,
    'sir-word-a-lot': SirWordALotProjectPage,
    lounge: LoungeProjectPage,
    hammeros: HammerOsProjectPage,
    beetle: BeetleProjectPage,
    'open-desktop-app': OpenDesktopAppProjectPage,
    'piml-net': PimlNetProjectPage,
    xboard: XboardProjectPage,
    stagecraft: StagecraftProjectPage,
    sunroom: SunroomProjectPage,
    texticle: TexticleProjectPage,
    tug: TugProjectPage,
    binder: BinderProjectPage,
    whdm: WhdmProjectPage,
    eaves: EavesProjectPage,
    panes: PanesProjectPage,
    graph: GraphProjectPage,
    filmstrip: FilmstripProjectPage,
    shelf: ShelfProjectPage,
    document: DocumentProjectPage,
    page: PageProjectPage,
    gallery: GalleryProjectPage,
    bentos: BentosProjectPage,
    flow: FlowProjectPage,
    capsules: CapsulesProjectPage,
  };
  const AppStyled = APP_STYLES[projectStyle];
  if (AppStyled) {
    return (
      <Suspense fallback={<Loading />}>
        <AppStyled />
      </Suspense>
    );
  }

  // Fallback to theme based routing if style is default
  if (fezcodexTheme === 'studio')
    return (
      <Suspense fallback={<Loading />}>
        <StudioProjectDetailPage />
      </Suspense>
    );

  if (fezcodexTheme === 'luxe') {
    return (
      <Suspense fallback={<Loading />}>
        <LuxeProjectDetailPage />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<Loading />}>
      <ProjectPage />
    </Suspense>
  );
};

export default ProjectRouteHandler;
