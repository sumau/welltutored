import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import { Shell } from "@/components/layout/Shell";
import { LoadingState } from "@/components/LoadingState";
import NotFound from "@/pages/not-found";
import { PUBLIC_RESOURCES_ENABLED } from "@/lib/features";
import { RouteMeta } from "./RouteMeta";
import { routePaths } from "./route-map";

const Home = lazy(() => import("@/pages/Home"));
const TutorProfile = lazy(() => import("@/pages/TutorProfile"));
const Resources = lazy(() => import("@/pages/Resources"));
const ResourceDetail = lazy(() => import("@/pages/ResourceDetail"));
const Enquiry = lazy(() => import("@/pages/Enquiry"));
// PROTOTYPE: kinds, Services and Classes (#176), from local fixture data.
const ProtoClasses = lazy(() => import("@/prototype/ClassesPage"));
const ProtoClassDetail = lazy(() => import("@/prototype/ClassDetail"));
const ProtoClassBook = lazy(() => import("@/prototype/ClassBook"));
const ProtoTutorOffers = lazy(() => import("@/prototype/TutorOffers"));
const ProtoOfferEditor = lazy(() => import("@/prototype/OfferEditor"));
const ProtoWaysToLearn = lazy(() => import("@/prototype/WaysToLearn"));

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
            <Route path={routePaths.public.enquiry} component={Enquiry} />
            <Route path="/prototype/sessions" component={ProtoClasses} />
            <Route path="/prototype/sessions/:id" component={ProtoClassDetail} />
            <Route path="/prototype/sessions/:id/book" component={ProtoClassBook} />
            <Route path="/prototype/tutors/:slug" component={ProtoTutorOffers} />
            <Route path="/prototype/workspace/offer" component={ProtoOfferEditor} />
            <Route path="/prototype/ways-to-learn" component={ProtoWaysToLearn} />
            <Route component={NotFound} />
          </Switch>
        </Suspense>
      </Shell>
    </>
  );
}

export default PublicRoutes;