import React, { useCallback, useEffect, useState } from 'react';
import { api, getAuthToken, setAuthToken } from './services/api.service';
import { connectSocket, disconnectSocket } from './services/socket.service';
import { useTheme } from './hooks/useTheme';
import {
  AnalyticsSummary,
  AttachmentRecord,
  AuditLogEntry,
  CommentVisibility,
  DeadLetterState,
  Property,
  ReadinessStatus,
  TechnicianSummary,
  Ticket,
  TicketComment,
  TicketPriority,
  TicketStatus,
  UserSession,
} from './types';
import { LoginPage } from './pages/LoginPage';
import { AppShell, NavSection } from './components/Layout/AppShell';
import { TicketWorkspace } from './components/Tickets/TicketWorkspace';
import { TicketDetailDrawer } from './components/Tickets/TicketDetailDrawer';
import {
  AssignTechnicianModal,
  CreateTicketModal,
  MergeTicketModal,
  ResolveModal,
  TriageModal,
} from './components/Modals/TicketModals';
import { AnalyticsPanel } from './components/Admin/AnalyticsPanel';
import { AuditLogPanel } from './components/Admin/AuditLogPanel';
import { DirectoryPanel } from './components/Admin/DirectoryPanel';
import { QueueMonitorPanel } from './components/Admin/QueueMonitorPanel';
import { InboundEmailPanel } from './components/Admin/InboundEmailPanel';
import { ToastItem, ToastStack } from './components/Common/Toast';

export const App: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [initializingSession, setInitializingSession] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [socketConnected, setSocketConnected] = useState<boolean>(false);

  const [activeSection, setActiveSection] = useState<NavSection>('tickets');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [technicians, setTechnicians] = useState<TechnicianSummary[]>([]);

  // Admin Operational Views
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [dlqState, setDlqState] = useState<DeadLetterState>({ redisAvailable: false, jobs: [] });
  const [readiness, setReadiness] = useState<ReadinessStatus | null>(null);

  // Active Drawer & Modals
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [drawerComments, setDrawerComments] = useState<TicketComment[]>([]);
  const [drawerAttachments, setDrawerAttachments] = useState<AttachmentRecord[]>([]);
  const [commentsLoading, setCommentsLoading] = useState<boolean>(false);
  const [uploadingAttachment, setUploadingAttachment] = useState<boolean>(false);

  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [triageTarget, setTriageTarget] = useState<Ticket | null>(null);
  const [assignTarget, setAssignTarget] = useState<{ ticket: Ticket; isReassign: boolean } | null>(null);
  const [resolveTarget, setResolveTarget] = useState<Ticket | null>(null);
  const [showMergeModal, setShowMergeModal] = useState<boolean>(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback(
    (variant: ToastItem['variant'], title: string, message?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, variant, title, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 5000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshData = useCallback(async (role?: UserSession['role']) => {
    const [ticketsData, propsData] = await Promise.all([api.getTickets(), api.getProperties()]);
    setTickets(ticketsData);
    setProperties(propsData);

    if (role === 'ORGANISATION_ADMIN') {
      const techs = await api.getTechnicians().catch(() => []);
      setTechnicians(techs);
    } else {
      setTechnicians([]);
    }
  }, []);

  const openTicketDrawer = useCallback(
    async (ticket: Ticket) => {
      setSelectedTicket(ticket);
      setCommentsLoading(true);
      try {
        const [detail, comments, attachments] = await Promise.all([
          api.getTicketDetail(ticket.id),
          api.getTicketComments(ticket.id),
          api.getTicketAttachments(ticket.id).catch(() => []),
        ]);
        setSelectedTicket(detail);
        setDrawerComments(comments);
        setDrawerAttachments(attachments);
      } catch (err) {
        notify('error', 'Unable to load ticket details', err instanceof Error ? err.message : undefined);
      } finally {
        setCommentsLoading(false);
      }
    },
    [notify]
  );

  const establishLiveSession = useCallback(
    (user: UserSession) => {
      connectSocket(
        (eventName) => {
          notify('info', 'Live update received', eventName.replace(':', ' '));
          void refreshData(user.role);
        },
        (connected) => setSocketConnected(connected)
      );
    },
    [notify, refreshData]
  );

  // Restore existing JWT session on initial mount without auto-login
  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      if (!getAuthToken()) {
        if (active) setInitializingSession(false);
        return;
      }

      try {
        const user = await api.getCurrentUser();
        if (!active) return;
        setCurrentUser(user);
        await refreshData(user.role);
        establishLiveSession(user);
      } catch {
        setAuthToken(null);
        if (active) setCurrentUser(null);
      } finally {
        if (active) setInitializingSession(false);
      }
    };

    void restoreSession();
    return () => {
      active = false;
      disconnectSocket();
    };
  }, [establishLiveSession, refreshData]);

  const handleLogin = async (email: string, password: string) => {
    setLoading(true);
    setLoginError(null);
    try {
      const result = await api.login(email, password);
      const profile = await api.getCurrentUser().catch(() => result.user);
      setCurrentUser(profile);
      setActiveSection('tickets');
      await refreshData(profile.role);
      establishLiveSession(profile);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    disconnectSocket();
    setSocketConnected(false);
    setAuthToken(null);
    setCurrentUser(null);
    setTickets([]);
    setProperties([]);
    setTechnicians([]);
    setSelectedTicket(null);
    setAnalytics(null);
    setAuditLogs([]);
    setDlqState({ redisAvailable: false, jobs: [] });
    setReadiness(null);
    setActiveSection('tickets');
    setLoginError(null);
  };

  const loadSectionData = async (section: NavSection) => {
    setActiveSection(section);
    if (!currentUser) return;
    try {
      if (section === 'analytics') {
        setAnalytics(await api.getAnalyticsSummary());
      } else if (section === 'audit') {
        setAuditLogs(await api.getAuditLogs(50));
      } else if (section === 'dlq') {
        const [dlq, ready] = await Promise.all([
          api.getDeadLetterJobs(),
          api.getReadiness().catch(() => null),
        ]);
        setDlqState(dlq);
        setReadiness(ready);
      } else if (section === 'directory' || section === 'tickets') {
        await refreshData(currentUser.role);
      }
    } catch (err) {
      notify('error', 'Failed to load section', err instanceof Error ? err.message : undefined);
    }
  };

  const handleManualRefresh = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      await loadSectionData(activeSection);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTicket = async (payload: {
    propertyId: string;
    unitId: string;
    category: string;
    priority: TicketPriority;
    title: string;
    description: string;
  }) => {
    setLoading(true);
    try {
      const created = await api.createTicket(payload);
      setShowCreateModal(false);
      await refreshData(currentUser?.role);
      notify('success', `Ticket ${created.ticketNumber} created`);
    } catch (err) {
      notify('error', 'Ticket creation failed', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  };

  const handleTriage = async (ticketId: string, category: string, priority: TicketPriority) => {
    setLoading(true);
    try {
      const updated = await api.triageTicket(ticketId, { category, priority });
      setTriageTarget(null);
      await refreshData(currentUser?.role);
      if (selectedTicket?.id === ticketId) void openTicketDrawer(updated);
      notify('success', `${updated.ticketNumber} triaged`);
    } catch (err) {
      notify('error', 'Triage failed', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (ticketId: string, technicianId: string, isReassign: boolean) => {
    setLoading(true);
    try {
      const updated = isReassign
        ? await api.reassignTicket(ticketId, technicianId)
        : await api.assignTicket(ticketId, technicianId);
      setAssignTarget(null);
      await refreshData(currentUser?.role);
      if (selectedTicket?.id === ticketId) void openTicketDrawer(updated);
      notify(
        'success',
        `${updated.ticketNumber} ${isReassign ? 'reassigned' : 'assigned'}`
      );
    } catch (err) {
      notify('error', 'Assignment failed', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (ticketId: string, status: TicketStatus, notes?: string) => {
    setLoading(true);
    try {
      const updated = await api.updateTicketStatus(ticketId, status, notes);
      setResolveTarget(null);
      await refreshData(currentUser?.role);
      if (selectedTicket?.id === ticketId) void openTicketDrawer(updated);
      notify('success', `${updated.ticketNumber} moved to ${status.replace('_', ' ')}`);
    } catch (err) {
      notify('error', 'Status update blocked', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  };

  const handleMerge = async (primaryId: string, duplicateId: string, reason: string) => {
    setLoading(true);
    try {
      await api.mergeTickets(primaryId, duplicateId, reason);
      setShowMergeModal(false);
      await refreshData(currentUser?.role);
      notify('success', 'Duplicate ticket merged and closed');
    } catch (err) {
      notify('error', 'Merge failed', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async (ticketId: string, content: string, visibility: CommentVisibility) => {
    setCommentsLoading(true);
    try {
      await api.createTicketComment(ticketId, { content, visibility });
      const [updatedComments] = await Promise.all([
        api.getTicketComments(ticketId),
        refreshData(currentUser?.role),
      ]);
      setDrawerComments(updatedComments);
      notify('success', 'Comment posted');
    } catch (err) {
      notify('error', 'Comment failed', err instanceof Error ? err.message : undefined);
    } finally {
      setCommentsLoading(false);
    }
  };

  const handleUploadAttachment = async (ticketId: string, file: File) => {
    setUploadingAttachment(true);
    try {
      const presigned = await api.presignAttachment({
        ticketId,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        fileSize: file.size,
      });

      try {
        await fetch(presigned.uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          body: file,
        });
      } catch {
        // Local storage fallback in environments without live object storage
      }

      await api.confirmAttachment(presigned.attachmentId);
      const [attachments] = await Promise.all([
        api.getTicketAttachments(ticketId),
        refreshData(currentUser?.role),
      ]);
      setDrawerAttachments(attachments);
      notify('success', 'Attachment uploaded', file.name);
    } catch (err) {
      notify('error', 'Attachment upload failed', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingAttachment(false);
    }
  };

  const handleReplayDlq = async (queueName: string, jobId: string) => {
    try {
      await api.replayDeadLetterJob(queueName, jobId);
      setDlqState(await api.getDeadLetterJobs());
      notify('success', `Replayed job #${jobId}`);
    } catch (err) {
      notify('error', 'Replay failed', err instanceof Error ? err.message : undefined);
    }
  };

  if (initializingSession) {
    return (
      <div className="login-page" style={{ color: 'var(--text-muted)', fontSize: '13.5px' }}>
        Restoring session...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginPage
          onLogin={handleLogin}
          loading={loading}
          error={loginError}
          onClearError={() => setLoginError(null)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const canCreateTicket =
    currentUser.role === 'RESIDENT' || currentUser.role === 'ORGANISATION_ADMIN';

  const openTicketCount = tickets.filter(
    (t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED'
  ).length;

  return (
    <>
      <AppShell
        user={currentUser}
        activeSection={activeSection}
        onSelectSection={(sec) => void loadSectionData(sec)}
        socketConnected={socketConnected}
        loading={loading}
        openTicketCount={openTicketCount}
        failedJobsCount={dlqState.jobs.length}
        onRefresh={() => void handleManualRefresh()}
        onNewRequest={canCreateTicket ? () => setShowCreateModal(true) : undefined}
        onSignOut={handleSignOut}
        theme={theme}
        onToggleTheme={toggleTheme}
      >
        {activeSection === 'tickets' && (
          <TicketWorkspace
            tickets={tickets}
            properties={properties}
            user={currentUser}
            loading={loading}
            onSelectTicket={(t) => void openTicketDrawer(t)}
            onOpenTriage={(t) => setTriageTarget(t)}
            onOpenAssign={(t, isReassign = false) => setAssignTarget({ ticket: t, isReassign })}
            onOpenResolve={(t) => setResolveTarget(t)}
            onOpenMerge={() => setShowMergeModal(true)}
            onStatusChange={(id, st, notes) => void handleStatusChange(id, st, notes)}
          />
        )}

        {activeSection === 'directory' && currentUser.role === 'ORGANISATION_ADMIN' && (
          <DirectoryPanel
            properties={properties}
            technicians={technicians}
            tickets={tickets}
          />
        )}

        {activeSection === 'analytics' && currentUser.role === 'ORGANISATION_ADMIN' && (
          <AnalyticsPanel analytics={analytics} />
        )}

        {activeSection === 'audit' && currentUser.role === 'ORGANISATION_ADMIN' && (
          <AuditLogPanel logs={auditLogs} />
        )}

        {activeSection === 'dlq' && currentUser.role === 'ORGANISATION_ADMIN' && (
          <QueueMonitorPanel
            dlqState={dlqState}
            readiness={readiness}
            onReplay={handleReplayDlq}
          />
        )}

        {activeSection === 'inbound' && currentUser.role === 'ORGANISATION_ADMIN' && (
          <InboundEmailPanel
            tickets={tickets}
            onProcessed={async () => {
              await refreshData(currentUser.role);
            }}
            onNotify={notify}
          />
        )}
      </AppShell>

      <TicketDetailDrawer
        ticket={selectedTicket}
        role={currentUser.role}
        comments={drawerComments}
        attachments={drawerAttachments}
        commentsLoading={commentsLoading}
        uploadingAttachment={uploadingAttachment}
        onClose={() => setSelectedTicket(null)}
        onAddComment={handleAddComment}
        onUploadAttachment={handleUploadAttachment}
        onOpenTriage={(t) => setTriageTarget(t)}
        onOpenAssign={(t, isReassign = false) => setAssignTarget({ ticket: t, isReassign })}
        onOpenResolve={(t) => setResolveTarget(t)}
        onStatusChange={(id, st, notes) => void handleStatusChange(id, st, notes)}
      />

      <CreateTicketModal
        open={showCreateModal}
        properties={properties}
        loading={loading}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateTicket}
      />

      <TriageModal
        ticket={triageTarget}
        loading={loading}
        onClose={() => setTriageTarget(null)}
        onSubmit={handleTriage}
      />

      <AssignTechnicianModal
        ticket={assignTarget?.ticket || null}
        isReassign={assignTarget?.isReassign || false}
        technicians={technicians}
        loading={loading}
        onClose={() => setAssignTarget(null)}
        onSubmit={handleAssign}
      />

      <ResolveModal
        ticket={resolveTarget}
        loading={loading}
        onClose={() => setResolveTarget(null)}
        onSubmit={async (id, notes) => {
          await handleStatusChange(id, 'RESOLVED', notes);
        }}
      />

      <MergeTicketModal
        open={showMergeModal}
        tickets={tickets}
        loading={loading}
        onClose={() => setShowMergeModal(false)}
        onSubmit={handleMerge}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export default App;
