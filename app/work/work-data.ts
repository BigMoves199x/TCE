export type WorkClient = {
  name: string;
  logo: string; // Local file under /public/work/logos
  website?: string;
};

export const workCategories = [
  "Branding",
  "Web & Technology",
  "Media & Print",
  "Projects & Consulting",
  "Art & Experiences",
] as const;

export type WorkCategory = (typeof workCategories)[number];

export type WorkProject = {
  id: string;
  title: string;
  client: string;
  category: WorkCategory;
  summary: string;
  services: string[];
  image: string; // Local file under /public/work/projects
  year?: string;
  href?: string; // Optional public website or case study
  featured?: boolean;
};

export const clients: WorkClient[] = [
  // Add only approved, real client logos.
  // { name: "Client name", logo: "/work/logos/client.svg" },
];

export const projects: WorkProject[] = [
  // Add only approved, completed projects.
  // {
  //   id: "project-slug",
  //   title: "Project title",
  //   client: "Client name",
  //   category: "Web & Technology",
  //   summary: "Describe the completed work and outcome.",
  //   services: ["Web development", "UI design"],
  //   image: "/work/projects/project.webp",
  //   year: "2026",
  //   href: "https://client.example.com",
  //   featured: true,
  // },
];
