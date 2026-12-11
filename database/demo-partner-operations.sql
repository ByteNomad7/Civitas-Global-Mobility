-- Development-only synthetic partner operations. No actual professional verification or referral.
begin;
create function civitas_private.create_demo_partner(p_owner uuid,p_country text,p_category text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 if p_country is null or p_country not in ('BR','MX','UY','CR') or p_category is null or p_category not in ('immigration_lawyer','healthcare_provider','translator','relocation_specialist') then raise exception 'Invalid partner input' using errcode='22023'; end if;
 insert into civitas_private.demo_partners(owner_id,country_code,category) values(p_owner,p_country,p_category) returning id into v_id;
 insert into civitas_private.demo_partner_checks(owner_id,partner_id,requirement) select p_owner,v_id,c from unnest(array['identity','professional_authority','scope_and_jurisdiction','credential_validity','insurance_or_documented_exception','disciplinary_check','agreement','privacy_and_referral_review','independent_compliance_review']) c;
 insert into civitas_private.demo_audit(owner_id,entity_id,action) values(p_owner,v_id,'partner.create');
 return v_id;
end $$;
create function civitas_private.review_demo_partner(p_owner uuid,p_id uuid,p_requirement text,p_status text,p_version integer) returns integer
language plpgsql security invoker set search_path='' as $$
declare v_partner civitas_private.demo_partners%rowtype; v_status text;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 if p_requirement is null or not(p_requirement=any(array['identity','professional_authority','scope_and_jurisdiction','credential_validity','insurance_or_documented_exception','disciplinary_check','agreement','privacy_and_referral_review','independent_compliance_review'])) or p_status is null or p_status not in ('pending','demo_checked','needs_review') or p_version is null or p_version<1 then raise exception 'Invalid review input' using errcode='22023'; end if;
 select * into v_partner from civitas_private.demo_partners where owner_id=p_owner and id=p_id for update;
 if not found then raise exception 'Not found' using errcode='P0002'; end if;
 if v_partner.version<>p_version or v_partner.status<>'demo_review' then raise exception 'Conflict' using errcode='40001'; end if;
 select status into v_status from civitas_private.demo_partner_checks where owner_id=p_owner and partner_id=p_id and requirement=p_requirement for update;
 if not found then raise exception 'Not found' using errcode='P0002'; end if;
 if v_status=p_status then raise exception 'Conflict' using errcode='40001'; end if;
 update civitas_private.demo_partner_checks set status=p_status where owner_id=p_owner and partner_id=p_id and requirement=p_requirement;
 update civitas_private.demo_partners set version=version+1,updated_at=now() where owner_id=p_owner and id=p_id;
 insert into civitas_private.demo_audit(owner_id,entity_id,action) values(p_owner,p_id,'partner.review');
 return v_partner.version+1;
end $$;
create function civitas_private.transition_demo_partner(p_owner uuid,p_id uuid,p_status text,p_version integer) returns integer
language plpgsql security invoker set search_path='' as $$
declare v_partner civitas_private.demo_partners%rowtype;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 if p_status is null or p_status not in ('research_pending','demo_review','demo_reviewed','suspended') or p_version is null or p_version<1 then raise exception 'Invalid transition input' using errcode='22023'; end if;
 select * into v_partner from civitas_private.demo_partners where owner_id=p_owner and id=p_id for update;
 if not found then raise exception 'Not found' using errcode='P0002'; end if;
 if v_partner.version<>p_version or not ((v_partner.status='research_pending' and p_status='demo_review') or (v_partner.status='demo_review' and p_status in ('research_pending','demo_reviewed','suspended')) or (v_partner.status='demo_reviewed' and p_status in ('demo_review','suspended')) or (v_partner.status='suspended' and p_status='demo_review')) then raise exception 'Conflict' using errcode='40001'; end if;
 if p_status='demo_reviewed' and (select count(*) from civitas_private.demo_partner_checks where owner_id=p_owner and partner_id=p_id and status='demo_checked')<>9 then raise exception 'Incomplete review' using errcode='40001'; end if;
 if p_status='demo_review' then update civitas_private.demo_partner_checks set status='pending' where owner_id=p_owner and partner_id=p_id; end if;
 update civitas_private.demo_partners set status=p_status,version=version+1,updated_at=now() where owner_id=p_owner and id=p_id;
 insert into civitas_private.demo_audit(owner_id,entity_id,action) values(p_owner,p_id,'partner.transition');
 return v_partner.version+1;
end $$;
create function civitas_private.link_demo_partner(p_owner uuid,p_case uuid,p_partner uuid) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_country text; v_partner civitas_private.demo_partners%rowtype;
begin
 perform civitas_private.lock_open_demo_case(p_owner,p_case);
 select country_code into v_country from civitas_private.demo_cases where owner_id=p_owner and id=p_case;
 select * into v_partner from civitas_private.demo_partners where owner_id=p_owner and id=p_partner for update;
 if not found then raise exception 'Not found' using errcode='P0002'; end if;
 if v_partner.country_code<>v_country or v_partner.status<>'demo_reviewed' or (select count(*) from civitas_private.demo_partner_checks where owner_id=p_owner and partner_id=p_partner and status='demo_checked')<>9 or exists(select 1 from civitas_private.demo_case_partners where owner_id=p_owner and case_id=p_case and partner_id=p_partner) then raise exception 'Conflict' using errcode='40001'; end if;
 insert into civitas_private.demo_case_partners(owner_id,case_id,partner_id,country_code) values(p_owner,p_case,p_partner,v_country);
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,p_partner,'partner.link');
 return p_partner;
end $$;
create function civitas_private.unlink_demo_partner(p_owner uuid,p_case uuid,p_partner uuid) returns uuid
language plpgsql security invoker set search_path='' as $$
begin
 perform civitas_private.lock_open_demo_case(p_owner,p_case);
 delete from civitas_private.demo_case_partners where owner_id=p_owner and case_id=p_case and partner_id=p_partner;
 if not found then raise exception 'Not found' using errcode='P0002'; end if;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,p_partner,'partner.unlink');
 return p_partner;
end $$;
revoke all on function civitas_private.create_demo_partner(uuid,text,text),civitas_private.review_demo_partner(uuid,uuid,text,text,integer),civitas_private.transition_demo_partner(uuid,uuid,text,integer),civitas_private.link_demo_partner(uuid,uuid,uuid),civitas_private.unlink_demo_partner(uuid,uuid,uuid) from public,anon,authenticated;
commit;
