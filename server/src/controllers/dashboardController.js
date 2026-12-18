import { Project } from '../models/Project.js';
import { Catalogue } from '../models/Catalogue.js';
import { Service } from '../models/Service.js';
import { Enquiry } from '../models/Enquiry.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalProjects,
    publishedProjects,
    draftProjects,
    featuredProjects,
    totalCatalogues,
    publishedCatalogues,
    totalServices,
    publishedServices,
    totalEnquiries,
    newEnquiries,
    inProgressEnquiries,
    recentEnquiries,
    recentProjects,
    recentCatalogues,
    recentServices,
    recentActivity,
  ] = await Promise.all([
    Project.countDocuments(),
    Project.countDocuments({ status: 'published' }),
    Project.countDocuments({ status: 'draft' }),
    Project.countDocuments({ featured: true }),
    Catalogue.countDocuments(),
    Catalogue.countDocuments({ status: 'published' }),
    Service.countDocuments(),
    Service.countDocuments({ status: 'published' }),
    Enquiry.countDocuments(),
    Enquiry.countDocuments({ status: 'New' }),
    Enquiry.countDocuments({ status: 'In Progress' }),
    Enquiry.find().sort({ createdAt: -1 }).limit(6).lean(),
    Project.find().sort({ updatedAt: -1 }).limit(4).select('name slug number status updatedAt img').lean(),
    Catalogue.find().sort({ updatedAt: -1 }).limit(4).select('title id number status updatedAt cover').lean(),
    Service.find().sort({ updatedAt: -1 }).limit(4).select('name num status updatedAt').lean(),
    ActivityLog.find().sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  const recentlyUpdated = [
    ...recentProjects.map((p) => ({
      type: 'Project',
      id: p._id,
      title: p.name,
      subtitle: `#${p.number} · ${p.status}`,
      updatedAt: p.updatedAt,
      link: `/admin/projects`,
    })),
    ...recentCatalogues.map((c) => ({
      type: 'Catalogue',
      id: c._id,
      title: c.title,
      subtitle: `#${c.number} · ${c.status}`,
      updatedAt: c.updatedAt,
      link: `/admin/catalogues`,
    })),
    ...recentServices.map((s) => ({
      type: 'Service',
      id: s._id,
      title: s.name,
      subtitle: `#${s.num} · ${s.status}`,
      updatedAt: s.updatedAt,
      link: `/admin/services`,
    })),
  ]
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .slice(0, 6);

  res.json({
    success: true,
    stats: {
      projects: {
        total: totalProjects,
        published: publishedProjects,
        draft: draftProjects,
        featured: featuredProjects,
      },
      catalogues: {
        total: totalCatalogues,
        published: publishedCatalogues,
        draft: totalCatalogues - publishedCatalogues,
      },
      services: {
        total: totalServices,
        published: publishedServices,
      },
      enquiries: {
        total: totalEnquiries,
        new: newEnquiries,
        inProgress: inProgressEnquiries,
      },
    },
    recentEnquiries,
    recentlyUpdated,
    recentActivity,
  });
});
