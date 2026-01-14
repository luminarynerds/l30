"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const tabs = ["All", "Published", "Draft", "Archived"];

interface CourseFiltersProps {
  totalCount: number;
}

export function CourseFilters({ totalCount }: CourseFiltersProps) {
  const [activeTab, setActiveTab] = useState("All");

  return (
    <>
      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search courses..." className="pl-10" />
        </div>

        <div className="flex items-center border rounded-lg p-1 bg-muted/30">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                activeTab === tab
                  ? "bg-background shadow-sm font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <Button variant="outline" size="sm">
          Filters
        </Button>
      </div>

      {/* Course Count */}
      <div className="flex items-center gap-2">
        <input type="checkbox" className="rounded border-muted-foreground/30" />
        <span className="text-sm text-muted-foreground">{totalCount} courses</span>
      </div>
    </>
  );
}
