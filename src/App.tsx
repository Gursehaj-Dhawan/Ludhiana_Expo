import { AppProvider, useApp } from './context/AppContext';
import { LayoutShell } from './components/ui/LayoutShell';
import { AuthSheet } from './components/ui/AuthSheet';
import { ToastHost } from './components/ui/MotionPrimitives';
import { OnboardingView } from './components/screens/OnboardingView';
import { HomeView } from './components/screens/HomeView';
import { ExploreView, HallDetailView } from './components/screens/ExploreView';
import { CompanyStallView } from './components/screens/CompanyStallView';
import { ProductDetailView, ProductsView } from './components/screens/ProductsView';
import { MessagesView } from './components/screens/MessagesView';
import { EnquiriesRfqView } from './components/screens/EnquiriesRfqView';
import {
  AdminDashboardView,
  BuyerDashboardView,
  ManufacturerDashboardView,
} from './components/screens/Dashboards';
import { IndustryRegisterWizard } from './components/screens/IndustryRegisterWizard';
import {
  NotificationsView,
  ProfileSettingsView,
  SavedItemsView,
  SubscriptionsView,
} from './components/screens/ProfileSettingsView';
import { BlueprintView } from './components/screens/BlueprintView';

function AppRouter() {
  const { route } = useApp();

  if (route.view === 'onboarding') {
    return (
      <>
        <OnboardingView />
        <AuthSheet />
        <ToastHost />
      </>
    );
  }

  let screen = <HomeView />;
  switch (route.view) {
    case 'home':
      screen = <HomeView />;
      break;
    case 'explore':
      screen = <ExploreView />;
      break;
    case 'hall':
      screen = <HallDetailView hallId={route.entityId ?? 'hall-a'} />;
      break;
    case 'stall':
      screen = (
        <CompanyStallView
          industryId={route.entityId ?? 'ind-satluj-steel'}
          initialTab={route.stallTab}
        />
      );
      break;
    case 'products':
      screen = <ProductsView initialQuery={route.query ?? ''} />;
      break;
    case 'product':
      screen = <ProductDetailView productId={route.entityId ?? 'prod-cr-coil'} />;
      break;
    case 'messages':
      screen = <MessagesView initialConversationId={route.entityId} />;
      break;
    case 'enquiries':
      screen = <EnquiriesRfqView initialTab={route.enquiriesTab} />;
      break;
    case 'buyer_dashboard':
      screen = <BuyerDashboardView />;
      break;
    case 'manufacturer_dashboard':
      screen = <ManufacturerDashboardView />;
      break;
    case 'admin':
      screen = <AdminDashboardView />;
      break;
    case 'register_industry':
      screen = <IndustryRegisterWizard />;
      break;
    case 'profile':
      screen = <ProfileSettingsView />;
      break;
    case 'saved':
      screen = <SavedItemsView />;
      break;
    case 'notifications':
      screen = <NotificationsView />;
      break;
    case 'subscriptions':
      screen = <SubscriptionsView />;
      break;
    case 'blueprint':
      screen = <BlueprintView />;
      break;
    default:
      screen = <HomeView />;
  }

  return (
    <LayoutShell>
      {screen}
      <AuthSheet />
      <ToastHost />
    </LayoutShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
