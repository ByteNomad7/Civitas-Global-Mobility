begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
insert into civitas_private.staff(user_id,role,active) values ('00000000-0000-4000-8000-000000000001','administrator',true),('00000000-0000-4000-8000-000000000002','administrator',true);
do $$
declare a uuid:='00000000-0000-4000-8000-000000000001'; b uuid:='00000000-0000-4000-8000-000000000002'; c uuid; d uuid; p uuid; req text; v integer;
begin
 c:=civitas_private.create_demo_case(a,civitas_private.create_demo_client(a),'BR');
 d:=civitas_private.create_demo_case(a,civitas_private.create_demo_client(a),'MX');
 if has_function_privilege('authenticated','civitas_private.create_demo_partner(uuid,text,text)','EXECUTE') or has_function_privilege('anon','civitas_private.link_demo_partner(uuid,uuid,uuid)','EXECUTE') then raise exception 'Browser grant'; end if;
 p:=civitas_private.create_demo_partner(a,'BR','translator');
 if (select count(*) from civitas_private.demo_partner_checks where partner_id=p)<>9 then raise exception 'Missing review checks'; end if;
 begin perform civitas_private.link_demo_partner(a,c,p); raise exception 'Unreviewed partner linked'; exception when serialization_failure then null; end;
 begin perform civitas_private.transition_demo_partner(b,p,'demo_review',1); raise exception 'Cross-owner access'; exception when no_data_found then null; end;
 v:=civitas_private.transition_demo_partner(a,p,'demo_review',1);
 begin perform civitas_private.transition_demo_partner(a,p,'demo_reviewed',v); raise exception 'Incomplete review accepted'; exception when serialization_failure then null; end;
 begin perform civitas_private.review_demo_partner(a,p,'identity','demo_checked',1); raise exception 'Stale version accepted'; exception when serialization_failure then null; end;
 foreach req in array array['identity','professional_authority','scope_and_jurisdiction','credential_validity','insurance_or_documented_exception','disciplinary_check','agreement','privacy_and_referral_review','independent_compliance_review'] loop
 v:=civitas_private.review_demo_partner(a,p,req,'demo_checked',v);
 end loop;
 v:=civitas_private.transition_demo_partner(a,p,'demo_reviewed',v);
 begin perform civitas_private.link_demo_partner(a,d,p); raise exception 'Wrong country accepted'; exception when serialization_failure then null; end;
 perform civitas_private.link_demo_partner(a,c,p);
 begin perform civitas_private.link_demo_partner(a,c,p); raise exception 'Duplicate link'; exception when serialization_failure then null; end;
 v:=civitas_private.transition_demo_partner(a,p,'suspended',v);
 if not exists(select 1 from civitas_private.demo_case_partners where case_id=c and partner_id=p) then raise exception 'Historical association lost'; end if;
 perform civitas_private.unlink_demo_partner(a,c,p);
 begin perform civitas_private.link_demo_partner(a,c,p); raise exception 'Suspended partner linked'; exception when serialization_failure then null; end;
 v:=civitas_private.transition_demo_partner(a,p,'demo_review',v);
 if (select count(*) from civitas_private.demo_partner_checks where partner_id=p and status='pending')<>9 then raise exception 'Review reset failed'; end if;
 perform civitas_private.transition_demo_case(a,c,'review',1);
 perform civitas_private.transition_demo_case(a,c,'planning',2);
 perform civitas_private.transition_demo_case(a,c,'closed',3);
 begin perform civitas_private.link_demo_partner(a,c,p); raise exception 'Closed case changed'; exception when serialization_failure then null; end;
 if (select count(*) from civitas_private.demo_audit where owner_id=a and action like 'partner.%')<>16 then raise exception 'Incorrect audit count'; end if;
 begin perform civitas_private.create_demo_partner(a,'BR','translator'); raise exception 'rollback probe'; exception when raise_exception then if sqlerrm<>'rollback probe' then raise; end if; end;
 if (select count(*) from civitas_private.demo_partners where owner_id=a)<>1 then raise exception 'Partner rollback failed'; end if;
 if (select count(*) from civitas_private.demo_audit where owner_id=a and action like 'partner.%')<>16 then raise exception 'Audit rollback failed'; end if;
end $$;
rollback;
