import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemedDialogsProvider } from "@/components/ui/themed-dialogs";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Index from "./pages/Index";
import RoutePrefetcher from "@/components/RoutePrefetcher";


const NotFound = lazy(() => import("./pages/NotFound"));
const ProjectRequirements = lazy(() => import("./pages/ProjectRequirements"));
const EditRequest = lazy(() => import("./pages/EditRequest"));
const Legal = lazy(() => import("./pages/Legal"));
const ServicePage = lazy(() => import("./pages/ServicePage"));
const ServicesIndex = lazy(() => import("./pages/ServicesIndex"));
const CandidateApply = lazy(() => import("./pages/CandidateApply"));
const PackageDetail = lazy(() => import("./pages/PackageDetail"));
const Packages = lazy(() => import("./pages/Packages"));
const Portfolio = lazy(() => import("./pages/Portfolio"));
const GetStarted = lazy(() => import("./pages/GetStarted"));
const ReferralLanding = lazy(() => import("./pages/ReferralLanding"));
const Closed = lazy(() => import("./pages/Closed"));
const LetsTalkPrompt = lazy(() => import("@/components/LetsTalkPrompt"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

// These needed the customer database, which is switched off.
const CLOSED_PATHS = [
  "/admin",
  "/portal",
  "/portal-login",
  "/reset-password",
  "/unsubscribe",
  "/order-success",
  "/customer-login",
  "/customer-portal",
  "/preview/:slug",
  "/auth/handoff",
  "/me",
  "/candidate-portal",
  "/vacancy/respond",
  "/call/:bookingId",
  "/meeting/:code",
  "/byow/edit/:ref",
  "/s/:ref",
  "/invoice/:token",
  "/invoices-admin",
];

const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background text-foreground/60 text-sm">
    Loading…
  </div>
);

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ThemedDialogsProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <RoutePrefetcher />
          <Suspense fallback={<RouteFallback />}>

            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/project-requirements" element={<ProjectRequirements />} />
              <Route path="/edit-request" element={<EditRequest />} />
              <Route path="/legal" element={<Legal />} />
              <Route path="/legal/:doc" element={<Legal />} />
              <Route path="/services" element={<ServicesIndex />} />
              <Route path="/services/:slug" element={<ServicePage />} />
              <Route path="/jobs/apply" element={<CandidateApply />} />
              <Route path="/packages" element={<Packages />} />
              <Route path="/packages/:slug" element={<PackageDetail />} />
              <Route path="/portfolio" element={<Portfolio />} />
              <Route path="/get-started" element={<GetStarted />} />
              <Route path="/byow" element={<Navigate to="/get-started" replace />} />
              <Route path="/work" element={<Navigate to="/jobs/apply" replace />} />
              <Route path="/r/:code" element={<ReferralLanding />} />
              {CLOSED_PATHS.map((path) => (
                <Route key={path} path={path} element={<Closed />} />
              ))}

              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          <Suspense fallback={null}>
            <LetsTalkPrompt />
          </Suspense>
        </BrowserRouter>
        </ThemedDialogsProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
