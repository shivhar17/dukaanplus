import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { DashboardLayout } from '../components/dashboard/DashboardLayout';
import { GroceryDashboard } from '../components/dashboard/GroceryDashboard';
import { SalonDashboard } from '../components/dashboard/SalonDashboard';
import { RepairDashboard } from '../components/dashboard/RepairDashboard';
import { CustomersPanel } from '../components/dashboard/CustomersPanel';
import { BillingPaymentsPanel } from '../components/dashboard/BillingPaymentsPanel';
import { AnalyticsPanel } from '../components/dashboard/AnalyticsPanel';
import { StorefrontCustomizer } from '../components/dashboard/StorefrontCustomizer';
import { DukaanPlusAIPanel } from '../components/dashboard/DukaanPlusAIPanel';
import { SubscriptionPanel } from '../components/dashboard/SubscriptionPanel';

export const DashboardPage: React.FC = () => {
  const { currentUser, activeBusiness } = useApp();
  const [activeTab, setActiveTab] = useState('overview');

  // Reset to overview when switching business category
  useEffect(() => {
    setActiveTab('overview');
  }, [activeBusiness?.profile.id]);

  if (!currentUser) {
    return <Navigate to="/auth" replace />;
  }

  if (!activeBusiness) {
    return <Navigate to="/select-business" replace />;
  }

  const category = activeBusiness.profile.category;

  const renderContent = () => {
    if (activeTab === 'customers') {
      return <CustomersPanel onOpenSubscriptionTab={() => setActiveTab('subscription')} />;
    }
    if (activeTab === 'payments') return <BillingPaymentsPanel />;
    if (activeTab === 'analytics') {
      return <AnalyticsPanel onOpenSubscriptionTab={() => setActiveTab('subscription')} />;
    }
    if (activeTab === 'storefront') return <StorefrontCustomizer />;
    if (activeTab === 'subscription') return <SubscriptionPanel />;
    if (activeTab === 'ai') {
      return <DukaanPlusAIPanel onOpenSubscriptionTab={() => setActiveTab('subscription')} />;
    }

    if (category === 'grocery') {
      return <GroceryDashboard activeTab={activeTab} onNavigateTab={setActiveTab} />;
    }
    if (category === 'salon') {
      return <SalonDashboard activeTab={activeTab} onNavigateTab={setActiveTab} />;
    }
    return <RepairDashboard activeTab={activeTab} onNavigateTab={setActiveTab} />;
  };

  return (
    <DashboardLayout activeTab={activeTab} onTabChange={setActiveTab}>
      {renderContent()}
    </DashboardLayout>
  );
};
