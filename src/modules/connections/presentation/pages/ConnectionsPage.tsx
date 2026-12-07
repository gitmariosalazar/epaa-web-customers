import '../styles/ConnectionsPage.css';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LayoutGrid, Network, Users } from 'lucide-react';
import { Tabs } from '@/shared/presentation/components/Tabs';
import type { TabItem } from '@/shared/presentation/components/Tabs';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { MyConnectionsTab } from '../components/tabs/MyConnectionsTab';
import { OverdueAccountsTab } from '../components/tabs/OverdueAccountsTab';
import { PendingReadingsTab } from '../components/tabs/PendingReadingsTab';

type ConnectionsPageTabId = 'connections' | 'overdue' | 'pending';

/**
 * OCP tab registry: each tab is completely isolated and mounted ONLY while
 * active, preventing cross-tab ViewModel side effects and unrelated requests.
 */
const TAB_RENDERERS: Record<ConnectionsPageTabId, () => React.ReactNode> = {
  connections: () => <MyConnectionsTab />,
  overdue: () => <OverdueAccountsTab />,
  pending: () => <PendingReadingsTab />
};

/**
 * Pure shell page for "Lista de Acometidas" (`/connections/list`).
 * Completely decoupled from `ConnectionsMapPage` (`/connections/map`).
 */
export const ConnectionsPage: React.FC = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] =
    useState<ConnectionsPageTabId>('connections');

  const tabs = useMemo<TabItem<ConnectionsPageTabId>[]>(
    () => [
      {
        id: 'connections',
        label: t('connections.tabs.allConnections'),
        icon: <LayoutGrid size={16} />
      },
      {
        id: 'overdue',
        label: t('connections.tabs.overdueAccounts'),
        icon: <Network size={16} />
      },
      {
        id: 'pending',
        label: t('connections.tabs.pendingReadings'),
        icon: <Users size={16} />
      }
    ],
    [t]
  );

  return (
    <PageLayout
      className="connections-page"
      header={
        <div className="connections-tabs-row">
          <Tabs
            tabs={tabs}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
        </div>
      }
    >
      {TAB_RENDERERS[activeTab]()}
    </PageLayout>
  );
};
