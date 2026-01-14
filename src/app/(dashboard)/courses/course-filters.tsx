"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition, useCallback } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const categories = [
  "Wellness",
  "Workplace",
  "Accessibility",
  "Customer service",
  "Intellectual freedom",
  "Safety",
  "Communications",
  "Technology",
  "Leadership",
  "Cataloging",
  "Programming",
  "Challenges",
  "Acquisitions",
  "Analytics",
];

const difficulties = ["beginner", "intermediate", "advanced"] as const;

const durations = [
  { label: "Quick (< 30 min)", value: "short" },
  { label: "Medium (30-60 min)", value: "medium" },
  { label: "Long (1+ hour)", value: "long" },
] as const;

export function CourseFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [searchValue, setSearchValue] = useState(searchParams.get("q") || "");

  const activeCategory = searchParams.get("category");
  const activeDifficulty = searchParams.get("difficulty");
  const activeDuration = searchParams.get("duration");

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });
      startTransition(() => {
        router.push(`/courses?${params.toString()}`);
      });
    },
    [router, searchParams]
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ q: searchValue });
  };

  const clearFilters = () => {
    setSearchValue("");
    startTransition(() => {
      router.push("/courses");
    });
  };

  const hasFilters = activeCategory || activeDifficulty || activeDuration || searchParams.get("q");

  return (
    <div className="space-y-4">
      {/* Search and Filter Controls */}
      <div className="flex gap-3 flex-wrap">
        <form onSubmit={handleSearch} className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search courses..."
            className="pl-10 bg-background"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
          />
        </form>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {(activeDifficulty || activeDuration) && (
                <Badge variant="secondary" className="ml-1 h-5 w-5 p-0 justify-center">
                  {[activeDifficulty, activeDuration].filter(Boolean).length}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Difficulty</DropdownMenuLabel>
            {difficulties.map((diff) => (
              <DropdownMenuCheckboxItem
                key={diff}
                checked={activeDifficulty === diff}
                onCheckedChange={(checked) =>
                  updateParams({ difficulty: checked ? diff : null })
                }
              >
                {diff.charAt(0).toUpperCase() + diff.slice(1)}
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Duration</DropdownMenuLabel>
            {durations.map((dur) => (
              <DropdownMenuCheckboxItem
                key={dur.value}
                checked={activeDuration === dur.value}
                onCheckedChange={(checked) =>
                  updateParams({ duration: checked ? dur.value : null })
                }
              >
                {dur.label}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1">
            <X className="h-4 w-4" />
            Clear
          </Button>
        )}
      </div>

      {/* Category Tags */}
      <div className="flex flex-wrap gap-2">
        <Badge
          variant={!activeCategory ? "default" : "outline"}
          className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors px-3 py-1"
          onClick={() => updateParams({ category: null })}
        >
          All
        </Badge>
        {categories.map((category) => (
          <Badge
            key={category}
            variant={activeCategory === category ? "default" : "outline"}
            className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors px-3 py-1"
            onClick={() =>
              updateParams({ category: activeCategory === category ? null : category })
            }
          >
            {category}
          </Badge>
        ))}
      </div>

      {/* Active Filters Summary */}
      {hasFilters && (
        <div className="flex flex-wrap gap-2 text-sm">
          {searchParams.get("q") && (
            <Badge variant="secondary" className="gap-1">
              Search: {searchParams.get("q")}
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => {
                  setSearchValue("");
                  updateParams({ q: null });
                }}
              />
            </Badge>
          )}
          {activeDifficulty && (
            <Badge variant="secondary" className="gap-1">
              {activeDifficulty}
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => updateParams({ difficulty: null })}
              />
            </Badge>
          )}
          {activeDuration && (
            <Badge variant="secondary" className="gap-1">
              {durations.find((d) => d.value === activeDuration)?.label}
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => updateParams({ duration: null })}
              />
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}
