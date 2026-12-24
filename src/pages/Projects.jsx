import { useEffect, useState } from 'react';
import RoomGallery from '../components/RoomGallery';
import { api, getApiError } from '../lib/api';
import ProjectWall from '../components/RoomGallery';

/* The Projects page is the walkable museum, with no hero, grid or CTA.
   RoomGallery shows a plain project grid only if WebGL is unavailable. */
export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Projects — MORAIS Architecture & Construction';
    let active = true;
    api
      .get('/api/public/projects')
      .then((res) => {
        if (active) setProjects(res.data.projects || []);
      })
      .catch((err) => {
        if (active) setError(getApiError(err, 'Unable to load projects.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#ECEAE2] text-sm text-[#101436]">
        Loading MORAIS gallery...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#ECEAE2] px-6 text-center text-sm text-[#101436]">
        {error}
      </div>
    );
  }

  if (!projects.length) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#ECEAE2] px-6 text-center text-sm text-[#101436]">
        No published projects are available yet.
      </div>
    );
  }

  return <ProjectWall items={projects} />;
}