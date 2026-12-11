import test from 'node:test';
import assert from 'node:assert/strict';
import {createAppointmentStore} from '../server/appointments.mjs';
test('appointments validate times, ownership, versions and terminal states',()=>{
 let now=new Date('2026-01-01T00:00:00Z');const run=createAppointmentStore({clock:()=>now});
 const body={caseId:'case-a',type:'planning_review',startsAt:'2026-01-02T10:00:00.000Z'};
 const create=run('owner-a','appointment.create',body);assert.equal(create.status,200);
 const id=create.record.id;
 assert.equal(run('owner-a','appointment.create',body).status,409);
 assert.equal(run('owner-b','appointment.read',{caseId:'case-a'}).items.length,0);
 assert.equal(run('owner-b','appointment.transition',{caseId:'case-a',id,status:'scheduled',version:1}).status,404);
 assert.equal(run('owner-a','appointment.transition',{caseId:'case-a',id,status:'scheduled',version:2}).status,409);
 assert.equal(run('owner-a','appointment.transition',{caseId:'case-a',id,status:'scheduled',version:1}).status,200);
 assert.equal(run('owner-a','appointment.transition',{caseId:'case-a',id,status:'completed',version:2}).status,409);
 now=new Date('2026-01-02T11:00:00Z');
 assert.equal(run('owner-a','appointment.transition',{caseId:'case-a',id,status:'completed',version:2}).status,200);
 assert.equal(run('owner-a','appointment.transition',{caseId:'case-a',id,status:'cancelled',version:3}).status,409);
 assert.equal(run('owner-a','appointment.create',{...body,startsAt:'2026-02-30T10:00:00.000Z'}).status,400);
});
