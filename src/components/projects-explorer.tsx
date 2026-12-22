"use client";

import { useState } from "react";

import { ProjectCard } from "@/components/project-card";
import { Button, Card } from "@/components/ui";
import type { Project } from "@/content/types";

const ALL_CATEGORIES = "All";

export interface ProjectsExplorerProps {
  projects: Project[];
}

export function ProjectsExplorer({ projects }: ProjectsExplorerProps) {
  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORIES);

  if (projects.length === 0) {
    return (
      <Card className="max-w-narrow">
        <p className="text-muted">Project case studies are being prepared.</p>
      </Card>
    );
  }

  const categories = [
    ALL_CATEGORIES,
    ...Array.from(
      new Set(
        projects
          .map((project) => project.category)
          .filter((category): category is string => Boolean(category)),
      ),
    ).sort((left, right) => left.localeCompare(right)),
  ];

  const filtered =
    activeCategory === ALL_CATEGORIES
      ? projects
      : projects.filter((project) => project.category === activeCategory);

  const statusText =
    activeCategory === ALL_CATEGORIES
      ? `Showing all ${filtered.length} ${filtered.length === 1 ? "project" : "projects"}.`
      : `Showing ${filtered.length} ${filtered.length === 1 ? "project" : "projects"} in ${activeCategory}.`;

  return (
    <div>
      <div role="group" aria-label="Filter projects by category" className="flex flex-wrap gap-2">
        {categories.map((category) => {
          const active = category === activeCategory;
          return (
            <Button
              key={category}
              type="button"
              size="sm"
              variant={active ? "primary" : "secondary"}
              aria-pressed={active}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </Button>
          );
        })}
      </div>

      <p role="status" aria-live="polite" className="mt-4 text-small text-muted">
        {statusText}
      </p>

      <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    </div>
  );
}
