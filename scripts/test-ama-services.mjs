import assert from 'node:assert/strict'
import {canCancel,isCode,isUUID,serviceLabel,STAFF_NEXT,statusLabel,validateRequest,validateStaffUpdate} from '../app/ama/services/service-model.ts'
const pass=x=>console.log('PASS:',x)
const id='12861484-b34b-4ea8-bbd9-9c08ff3ab28e'
const v='2026-12-16T18:22:01.000Z'
const description='Revision de un plano minero'
assert.deepEqual(validateRequest('plans',' '+description+' ','','on'),{service_code:'plans',description,project_id:null,consent:true});pass('Valid personal request')
assert.equal(validateRequest('survey',description,id,'on').project_id,id);pass('Optional project reference')
assert.equal(validateRequest('admin',description,'','on'),null);assert.equal(isCode(null),false);pass('Invalid service rejected')
assert.equal(validateRequest('plans','x','','on'),null);assert.equal(validateRequest('plans','a'.repeat(1501),'','on'),null);pass('Description limits')
assert.equal(validateRequest('plans',description,'bad','on'),null);assert.equal(isUUID({}),false);pass('Invalid project ID rejected')
assert.equal(validateRequest('plans',description,'',null),null);pass('Explicit consent required')
assert.deepEqual(validateStaffUpdate(id,'responded','Propuesta disponible',v),{id,status:'responded',response_note:'Propuesta disponible',version:v});pass('Staff response input')
assert.equal(validateStaffUpdate(id,'responded',' ',v),null);pass('Response text required')
assert.equal(validateStaffUpdate(id,'paid','Test',v),null);assert.equal(validateStaffUpdate(id,'closed','Test','bad'),null);pass('Status and version guard')
assert.equal(canCancel('received'),true);assert.equal(canCancel('in_review'),true);assert.equal(canCancel('responded'),false);pass('Cancellation eligibility')
assert.deepEqual(STAFF_NEXT.closed,[]);assert.deepEqual(STAFF_NEXT.cancelled,[]);assert.ok(!STAFF_NEXT.received.includes('closed'));pass('Terminal and transition states')
assert.equal(statusLabel('unknown'),'Estado no disponible');assert.equal(serviceLabel('unknown'),'Servicio profesional');pass('Unknown values safely displayed')
console.log('AMA SERVICES MODEL: 12/12 TESTS PASSED')
