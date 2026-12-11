-- Development-only reporting and persistent internal notification reconciliation.
begin;
create function civitas_private.demo_alert_candidates(p_owner uuid)
returns table(kind text,entity_id uuid,case_id uuid)
language plpgsql stable security invoker set search_path='' as $$
declare today date := (now() at time zone 'UTC')::date;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 return query
 select case when t.due_date<today then 'task_overdue' else 'task_due_soon' end,t.id,c.id
 from civitas_private.demo_tasks t join civitas_private.demo_cases c on c.owner_id=t.owner_id and c.id=t.case_id
 where c.owner_id=p_owner and c.status<>'closed' and t.status in ('pending','in_progress') and t.due_date<=today+7
 union all
 select case when exists(select 1 from civitas_private.demo_checklists l where l.owner_id=p_owner and l.case_id=c.id) then 'checklist_incomplete' else 'checklist_not_initialized' end,c.id,c.id
 from civitas_private.demo_cases c where c.owner_id=p_owner and c.status<>'closed' and (select count(*) from civitas_private.demo_checklists l where l.owner_id=p_owner and l.case_id=c.id and l.status='demo_checked')<5
 union all
 select case when p.status='suspended' then 'partner_suspended' when p.status='demo_reviewed' then 'partner_demo_review_due' else 'partner_review_pending' end,p.id,null::uuid
 from civitas_private.demo_partners p where p.owner_id=p_owner and (p.status in ('research_pending','demo_review','suspended') or (p.status='demo_reviewed' and p.updated_at<=now()-interval '2160 hours'));
end $$;
create function civitas_private.reconcile_demo_notifications(p_owner uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare v_created integer; v_resolved integer;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 -- Serialize reconciliations for an owner. A single materialized snapshot drives both writes.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('civitas-notifications:'||p_owner::text,0));
 with candidates as materialized (select * from civitas_private.demo_alert_candidates(p_owner)),
 resolved as (
 update civitas_private.demo_notification_history h set resolved_at=greatest(now(),h.created_at)
 where h.owner_id=p_owner and h.resolved_at is null and not exists(select 1 from candidates a where a.kind=h.kind and a.entity_id=h.entity_id and a.case_id is not distinct from h.case_id)
 returning h.id),
 inserted as (
 insert into civitas_private.demo_notification_history(owner_id,kind,entity_id,case_id)
 select p_owner,a.kind,a.entity_id,a.case_id from candidates a
 on conflict do nothing returning id)
 select (select count(*) from inserted),(select count(*) from resolved) into v_created,v_resolved;
 return jsonb_build_object('created',v_created,'resolved',v_resolved,'deliveryEnabled',false);
end $$;
create function civitas_private.read_demo_report(p_owner uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare today date := (now() at time zone 'UTC')::date; v_report jsonb;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 select jsonb_build_object(
 'kind','synthetic','asOf',now(),
 'clients',(select count(*) from civitas_private.demo_clients where owner_id=p_owner),
 'cases',(select jsonb_build_object('total',count(*),'active',count(*) filter(where status<>'closed'),'byStatus',jsonb_build_object('draft',count(*) filter(where status='draft'),'review',count(*) filter(where status='review'),'planning',count(*) filter(where status='planning'),'closed',count(*) filter(where status='closed'))) from civitas_private.demo_cases where owner_id=p_owner),
 'tasks',(select jsonb_build_object('total',count(*),'completed',count(*) filter(where t.status='completed'),'activeOverdue',count(*) filter(where c.status<>'closed' and t.status in ('pending','in_progress') and t.due_date<today)) from civitas_private.demo_tasks t join civitas_private.demo_cases c on c.owner_id=t.owner_id and c.id=t.case_id where t.owner_id=p_owner),
 'checklists',(select jsonb_build_object('total',count(*),'checked',count(*) filter(where status='demo_checked')) from civitas_private.demo_checklists where owner_id=p_owner),
 'partners',(select jsonb_build_object('total',count(*),'byStatus',jsonb_build_object('research_pending',count(*) filter(where status='research_pending'),'demo_review',count(*) filter(where status='demo_review'),'demo_reviewed',count(*) filter(where status='demo_reviewed'),'suspended',count(*) filter(where status='suspended'))) from civitas_private.demo_partners where owner_id=p_owner),
 'caseProgress',(select coalesce(jsonb_agg(jsonb_build_object('caseId',c.id,'destination',c.country_code,'status',c.status,'tasks',t.stats,'checklist',l.stats) order by c.id),'[]'::jsonb) from civitas_private.demo_cases c
 cross join lateral (select jsonb_build_object('total',count(*),'completed',count(*) filter(where status='completed'),'overdue',count(*) filter(where c.status<>'closed' and status in ('pending','in_progress') and due_date<today)) stats from civitas_private.demo_tasks where owner_id=p_owner and case_id=c.id) t
 cross join lateral (select jsonb_build_object('total',count(*),'checked',count(*) filter(where status='demo_checked'),'initialized',count(*)>0) stats from civitas_private.demo_checklists where owner_id=p_owner and case_id=c.id) l where c.owner_id=p_owner),
 'notifications',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'type',kind,'entityId',entity_id,'caseId',case_id,'createdAt',created_at,'kind','synthetic') order by created_at,id),'[]'::jsonb) from civitas_private.demo_notification_history where owner_id=p_owner and resolved_at is null),
 'notificationHistory',(select jsonb_build_object('total',count(*),'resolved',count(*) filter(where resolved_at is not null),'active',count(*) filter(where resolved_at is null)) from civitas_private.demo_notification_history where owner_id=p_owner),
 'deliveryEnabled',false,'commercialOperationsEnabled',false) into v_report;
 return v_report;
end $$;
revoke all on function civitas_private.demo_alert_candidates(uuid),civitas_private.reconcile_demo_notifications(uuid),civitas_private.read_demo_report(uuid) from public,anon,authenticated;
commit;
