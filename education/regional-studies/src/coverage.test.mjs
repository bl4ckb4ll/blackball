import {test} from 'node:test';
import assert from 'node:assert/strict';
import {load,verify} from '../build.mjs';
import {coverage} from './coverage.mjs';

test('One Kansas course serves two credentials and leaves Brazilian Studies open',()=>{
  const data=load();
  const {directory,gaps}=coverage(data);
  const school=directory.find(r=>r.unitid==='155317');
  assert.equal(school.programs,'3');
  assert.equal(school.courses_with_titles,'1');
  assert.equal(school.courses_with_tasks,'1');
  assert.deepEqual(gaps.filter(p=>p.school===school.school).map(p=>p.program),['Brazilian Studies']);
  assert.equal(data.paths.filter(p=>p.courses.split('|').includes('ku-plsh204')).length,2);
});

test('Project reports do not fill reading gaps',()=>{
  const {gaps}=coverage(load());
  assert.deepEqual(gaps.filter(g=>g.evidence==='project only').map(g=>g.courses).sort(),
    ['iu-ukr223-s24','uiuc-ukr113-f22']);
});

test('The December 19 comparison separates work, titles and rules alone',()=>{
  const {followUp}=load();
  assert.equal(followUp.filter(f=>f.evidence==='named materials').length,10);
  assert.equal(followUp.filter(f=>f.evidence==='project only').length,2);
  assert.equal(followUp.filter(f=>f.evidence==='program only').length,21);
});

test('A duplicate course within a program or a link across campuses fails the build',()=>{
  const data=load();
  const path=data.paths.find(p=>p.courses==='ku-plsh204');
  path.courses+='|ku-plsh204';
  assert.throws(()=>verify(data),{code:'ERR_ASSERTION'});
  path.courses='wes-207-s19';
  assert.throws(()=>verify(data),/wes-207-s19/);
});

test('A task cannot silently cite another instructor’s document',()=>{
  const data=load();
  data.tasks[0].source=data.courses.find(c=>c.id==='ku-plsh204').source;
  assert.throws(()=>verify(data),/wes-207-s23/);
});

test('Unlabelled additions and stale campus totals fail the build',()=>{
  const data=load();
  const last=data.selections.pop();
  assert.throws(()=>verify(data),new RegExp(last.reading));
  data.selections.push(last);
  const row=data.programs.find(p=>p.id==='155317'&&p.year==='2025'&&p.first);
  row.first='999';
  assert.throws(()=>verify(data),{code:'ERR_ASSERTION'});
});
