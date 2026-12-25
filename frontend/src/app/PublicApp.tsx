import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import { Shell } from "@/components/layout/Shell";
import { LoadingState } from "@/components/LoadingState";
import NotFound from "@/pages/NotFound";
import { PUBLIC_RESOURCES_ENABLED } from "@/lib/features";
import { RouteMeta } from "./RouteMeta";
import { routePaths } from "./route-map";

const Home = lazy(() => import("@/pages/public/Home"));
const TutorProfile = lazy(() => import("@/pages/public/TutorProfile"));
const Resources = lazy(() => import("@/pages/public/Resources"));
const ResourceDetail = lazy(() => import("@/pages/public/ResourceDetail"));
const Enquiry = lazy(() => import("@/pages/public/Enquiry"));
const WhatsOn = lazy(() => import("@/pages/public/WhatsOn"));
const WaysToLearn = lazy(() => import("@/pages/public/WaysToLearn"));

function RouteLoading() {
  return <LoadingState message="Loading page..." />;
}

export function PublicRoutes() {
  return (
    <>
      <RouteMeta />
      <Shell isSignedIn={false}>
        <Suspense fallback={<RouteLoading />}>
          <Switch>
            <Route path={routePaths.public.home} component={Home} />
            <Route path={routePaths.public.tutorProfile} component={TutorProfile} />
            {PUBLIC_RESOURCES_ENABLED && (
              <Route path={routePaths.public.resources} component={Resources} />
            )}
            {PUBLIC_RESOURCES_ENABLED && (
              <Route path={routePaths.public.resourceDetail} component={ResourceDetail} />
            )}
            <Route path={routePaths.public.whatsOn} component={WhatsOn} />
            <Route path={routePaths.public.waysToLearn} component={WaysToLearn} />
            <Route path={routePaths.public.enquiry} component={Enquiry} />
            <Route component={NotFound} />
          </Switch>
        </Suspense>
      </Shell>
    </>
  );
}

export default PublicRoutes;
