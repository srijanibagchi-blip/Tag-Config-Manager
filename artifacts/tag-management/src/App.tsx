import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import TagsPage from "@/pages/tags";
import ApprovalsPage from "@/pages/approvals";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
  },
});

function SettingsPlaceholder() {
  return (
    <div className="min-h-screen bg-background p-8">
      <h1 className="text-2xl font-display font-bold">Settings</h1>
      <p className="text-muted-foreground mt-2">Settings page placeholder.</p>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={TagsPage} />
      <Route path="/approvals" component={ApprovalsPage} />
      <Route path="/settings" component={SettingsPlaceholder} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
