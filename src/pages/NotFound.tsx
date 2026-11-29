/**
 * 404. Signed-in users are pointed to their role home, visitors to "/".
 */
import { Link } from "react-router-dom";
import { ArrowLeft, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { site } from "@/config/site";

const NotFound = () => {
  const { user, loading, home } = useAuth();
  const target = user && !loading ? home : "/";

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-sm text-center">
        <Link to={target} className="mx-auto mb-8 inline-flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Wrench className="h-5 w-5" aria-hidden />
          </span>
          <span className="font-bold">{site.name}</span>
        </Link>
        <p className="text-sm font-semibold text-muted-foreground tabular-nums">404</p>
        <h1 className="mt-2 text-2xl font-bold">Page not found</h1>
        <p className="mt-2 text-muted-foreground">The page you are looking for does not exist or has moved.</p>
        <Button asChild className="mt-8">
          <Link to={target}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            {user ? "Back to my home" : "Back to home"}
          </Link>
        </Button>
      </div>
    </main>
  );
};

export default NotFound;
