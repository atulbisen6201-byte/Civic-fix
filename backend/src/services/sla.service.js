import { issuesStore, notificationsStore } from '../data/mockStore.js';
import { supabase, isSupabaseConfigured } from '../config/supabase.js';

export async function executeSlaEscalation({
  actorName = 'System SLA Monitor',
  actorRole = 'system',
  actorId = 'system'
} = {}) {
  const now = new Date();
  const nowIso = now.toISOString();
  const escalatedResults = [];

  // Active statuses subject to SLA monitoring
  const activeUnresolvedStatuses = ['reported', 'under_review', 'assigned', 'in_progress', 'reopened'];

  // 1. In-Memory / Mock Store processing (Demo & Offline Mode)
  for (const issue of issuesStore) {
    if (
      activeUnresolvedStatuses.includes(issue.status) &&
      issue.target_resolution_date &&
      new Date(issue.target_resolution_date) < now &&
      !issue.is_escalated
    ) {
      // Atomic state change
      issue.is_escalated = true;
      issue.escalated_at = nowIso;
      issue.priority = 'urgent';
      issue.updated_at = nowIso;

      if (!issue.timeline) issue.timeline = [];

      // Idempotent timeline check: prevent duplicate escalation milestones
      const hasEscalatedTimeline = issue.timeline.some(
        t => t.title && (t.title.includes('SLA Escalated') || t.title.includes('SLA Breach'))
      );
      if (!hasEscalatedTimeline) {
        issue.timeline.push({
          id: `t-esc-${Date.now()}-${issue.id}`,
          complaint_id: issue.id,
          status: issue.status,
          title: '🚨 SLA Escalated to Urgent',
          description: `Mandated target deadline (${new Date(issue.target_resolution_date).toLocaleString()}) elapsed without closure. Priority elevated to Urgent.`,
          performed_by_name: actorName,
          role: actorRole,
          timestamp: nowIso
        });
      }

      // Idempotent notification check
      const notifUserId = issue.assigned_staff_id || issue.citizen_id;
      if (notifUserId) {
        const alreadyNotified = notificationsStore.some(
          n => n.complaint_id === issue.id && n.type === 'sla_warning'
        );
        if (!alreadyNotified) {
          notificationsStore.unshift({
            id: `notif-esc-${Date.now()}-${issue.id}`,
            user_id: notifUserId,
            title: '🚨 SLA Deadline Breached - Escalated to Urgent',
            message: `Ticket ${issue.ticket_number} has breached its mandated resolution deadline and has been elevated to Urgent priority.`,
            complaint_id: issue.id,
            ticket_number: issue.ticket_number,
            read: false,
            created_at: nowIso,
            type: 'sla_warning'
          });
        }
      }

      escalatedResults.push({
        id: issue.id,
        ticket_number: issue.ticket_number,
        title: issue.title,
        priority: issue.priority,
        target_resolution_date: issue.target_resolution_date,
        is_escalated: true,
        escalated_at: issue.escalated_at
      });
    }
  }

  // 2. Cloud Mode (Supabase PostgreSQL) atomic database query
  if (isSupabaseConfigured && supabase) {
    try {
      // Atomic condition: UPDATE ... WHERE is_escalated = FALSE
      // PostgreSQL atomic row-locking guarantees multi-instance concurrency safety
      const { data: dbEscalated, error: dbErr } = await supabase
        .from('issues')
        .update({
          priority: 'urgent',
          is_escalated: true,
          escalated_at: nowIso,
          updated_at: nowIso
        })
        .eq('is_escalated', false)
        .in('status', activeUnresolvedStatuses)
        .lt('target_resolution_date', nowIso)
        .select('id, ticket_number, title, assigned_staff_id, citizen_id, target_resolution_date');

      if (!dbErr && Array.isArray(dbEscalated) && dbEscalated.length > 0) {
        for (const item of dbEscalated) {
          // Idempotent insert into issue_updates
          await supabase.from('issue_updates').insert([{
            issue_id: item.id,
            title: '🚨 SLA Escalated to Urgent',
            description: `Mandated deadline (${new Date(item.target_resolution_date).toLocaleDateString()}) elapsed without closure. Priority escalated to Urgent.`,
            performed_by: actorId === 'system' ? (item.assigned_staff_id || item.citizen_id) : actorId,
            performed_by_name: actorName,
            role: actorRole === 'system' ? 'admin' : actorRole
          }]);

          // Idempotent notification dispatch
          const targetUser = item.assigned_staff_id || item.citizen_id;
          if (targetUser) {
            await supabase.from('notifications').insert([{
              user_id: targetUser,
              issue_id: item.id,
              ticket_number: item.ticket_number,
              title: '🚨 SLA Deadline Breached - Escalated to Urgent',
              message: `Ticket ${item.ticket_number} has breached its mandated SLA deadline and is now marked Urgent.`,
              type: 'sla_warning'
            }]);
          }

          if (!escalatedResults.some(r => r.id === item.id)) {
            escalatedResults.push({
              id: item.id,
              ticket_number: item.ticket_number,
              title: item.title,
              priority: 'urgent',
              is_escalated: true,
              escalated_at: nowIso
            });
          }
        }
      }
    } catch (err) {
      console.warn('[SLA Escalation Worker] Supabase atomic scan error:', err.message);
    }
  }

  return {
    success: true,
    count: escalatedResults.length,
    escalated_issues: escalatedResults,
    message: escalatedResults.length > 0
      ? `Successfully escalated ${escalatedResults.length} overdue complaint(s) to Urgent.`
      : 'SLA Scan complete: No overdue complaints requiring escalation.'
  };
}
