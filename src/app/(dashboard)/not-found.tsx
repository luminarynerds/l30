import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileQuestion, Home, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
            <FileQuestion className="h-6 w-6 text-muted-foreground" />
          </div>
          <CardTitle>Page not found</CardTitle>
          <CardDescription>
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Link href="/dashboard" className={buttonVariants({ className: "w-full" })}>
            <Home className="h-4 w-4 mr-2" />
            Go to Dashboard
          </Link>
          <Link href="/courses" className={buttonVariants({ variant: "outline", className: "w-full" })}>
            <Search className="h-4 w-4 mr-2" />
            Browse Courses
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
