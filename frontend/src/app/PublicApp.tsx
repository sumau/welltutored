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
// PROTOTYPE: Session Types and Sessions, from local fixture data.
const ProtoSessions = lazy(() => import("@/prototype/SessionsPage"));
const ProtoSessionDetail = lazy(() => import("@/prototype/SessionDetail"));
const ProtoSessionBook = lazy(() => import("@/prototype/SessionBook"));
const ProtoTutorOffers = lazy(() => import("@/prototype/TutorOffers"));
const ProtoOfferEditor = lazy(() => import("@/prototype/OfferEditor"));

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
            <Route path="/prototype/sessions" component={ProtoSessions} />
            <Route path="/prototype/sessions/:id" component={ProtoSessionDetail} />
            <Route path="/prototype/sessions/:id/book" component={ProtoSessionBook} />
            <Route path="/prototype/tutors/:slug" component={ProtoTutorOffers} />
            <Route path="/prototype/workspace/offer" component={ProtoOfferEditor} />
            <Route component={NotFound} />
          </Switch>
        </Suspense>
      </Shell>
    </>
  );
}

export default PublicRoutes;