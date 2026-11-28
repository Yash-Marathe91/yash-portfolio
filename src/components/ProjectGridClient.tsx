"use client";

import { useState, useMemo } from "react";
import { ArrowRight } from "lucide-react";

export interface ProjectGridItem {
  id: string;
  category: string;
  node: React.ReactNode;
}

export default function ProjectGridClient({
  items,
}: {
  items: ProjectGridItem[];
}) {
  const [showAll, setShowAll] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(items.map((item) => item.category).filter(Boolean))
    );
    return ["ALL", ...unique];
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === "ALL") return items;
    return items.filter((item) => item.category === selectedCategory);
  }, [items, selectedCategory]);

  const displayedItems = showAll ? filteredItems : filteredItems.slice(0, 8);

  return (
    <div className="flex flex-col gap-10 w-full">
      {/* Category Filter Tabs */}
      {categories.length > 2 && (
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setShowAll(false);
                }}
                className={`px-2.5 py-1.5 sm:px-4 sm:py-2 text-[10px] sm:text-xs font-mono uppercase tracking-wider sm:tracking-widest border transition-all cursor-pointer ${
                  active
                    ? "bg-primary-container text-on-primary-container border-primary"
                    : "bg-surface-elevated/60 text-on-surface-variant border-border-glass hover:border-primary/50 hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {items.length === 0 ? (
          <div className="col-span-full py-12 text-on-surface-variant font-mono uppercase tracking-widest text-center">
            Fetching projects from database...
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="col-span-full py-12 text-on-surface-variant font-mono uppercase tracking-widest text-center">
            No projects in this category yet.
          </div>
        ) : (
          displayedItems.map((item) => <div key={item.id}>{item.node}</div>)
        )}
      </div>

      {filteredItems.length > 8 && !showAll && (
        <div className="flex justify-center mt-2">
          <button
            onClick={() => setShowAll(true)}
            className="group relative z-10 flex items-center justify-center gap-2 sm:gap-3 border border-border-glass text-on-surface px-5 py-3 sm:px-8 sm:py-4 uppercase hover:bg-surface-elevated hover:border-primary transition-colors w-full sm:w-auto text-center font-mono text-xs sm:text-sm tracking-widest cursor-pointer"
          >
            View More Projects ({filteredItems.length - 8} more)
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      )}
    </div>
  );
}
