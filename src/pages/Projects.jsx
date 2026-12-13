import { useEffect } from 'react';
import RoomGallery from '../components/RoomGallery';
import { projects } from '../data/projects';

/* The Projects page is the walkable museum, with no hero, grid or CTA.
   RoomGallery shows a plain project grid only if WebGL is unavailable. */
export default function Projects() {
  useEffect(() => {
    document.title = 'Projects — MORAIS Architecture & Construction';
  }, []);

  return <RoomGallery items={projects} />;
}