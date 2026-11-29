'use strict';

// With lazy tabs, a lookup control (eg fng-ui-select) on a tab that has never been selected is not
// compiled, so it never registers its conversion.  The application can still put the {id, text}
// object a converted lookup holds into the record (Plait decorates review requirements' event types
// this way), and without a conversion convertToMongoModel used to send that object to the server,
// which failed to cast it to an ObjectId.
describe('saving lookups with no conversion registered', function () {

  var RecordHandlerService, scope;

  beforeEach(angular.mock.module('formsAngular'));

  beforeEach(inject(function ($rootScope, _RecordHandlerService_) {
    RecordHandlerService = _RecordHandlerService_;
    scope = $rootScope.$new();
    scope.conversions = {};
  }));

  var schema = [
    { name: 'owner', label: 'Owner', ref: 'person' },
    { name: 'helpers', label: 'Helpers', ref: 'person', array: true },
    { name: 'nickname', label: 'Nickname', type: 'text' },
    {
      name: 'reqs', label: 'Requirements', schema: [
        { name: 'reqs.eventType', label: 'Event Type', ref: 'eventType' },
        { name: 'reqs.frequency', label: 'Frequency', type: 'number' }
      ]
    }
  ];

  it('saves the id of an {id, text} lookup, at the top level and in a sub-schema', function () {
    var record = {
      owner: { id: 'aaaaaaaaaaaaaaaaaaaaaaa1', text: 'Owner' },
      helpers: [{ id: 'aaaaaaaaaaaaaaaaaaaaaaa2', text: 'Helper' }, 'aaaaaaaaaaaaaaaaaaaaaaa3'],
      reqs: [
        { eventType: { id: 'bbbbbbbbbbbbbbbbbbbbbbb1', text: 'Annual Review' }, frequency: 12 },
        { eventType: 'bbbbbbbbbbbbbbbbbbbbbbb2', frequency: 6 }
      ]
    };
    var result = RecordHandlerService.convertToMongoModel(schema, record, 0, scope);
    expect(result.owner).toBe('aaaaaaaaaaaaaaaaaaaaaaa1');
    expect(result.helpers).toEqual(['aaaaaaaaaaaaaaaaaaaaaaa2', 'aaaaaaaaaaaaaaaaaaaaaaa3']);
    expect(result.reqs[0].eventType).toBe('bbbbbbbbbbbbbbbbbbbbbbb1');
    expect(result.reqs[0].frequency).toBe(12);
    // a plain id is left as it is
    expect(result.reqs[1].eventType).toBe('bbbbbbbbbbbbbbbbbbbbbbb2');
  });

  it('leaves fields that are not lookups alone', function () {
    var record = { nickname: { id: 'x', text: 'y' } };
    var result = RecordHandlerService.convertToMongoModel(schema, record, 0, scope);
    expect(result.nickname).toEqual({ id: 'x', text: 'y' });
  });
});
