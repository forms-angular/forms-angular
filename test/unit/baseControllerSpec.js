'use strict';

describe('BaseCtrl', function () {

  var $httpBackend;
  var scope;
  var ctrl;
  var RoutingService = {
    parsePathFunc: function () {
      return function  () {
        return {modelName: 'collection', newRecord: true};
      };
    }
  };


  beforeEach(function () {
    angular.mock.module('formsAngular');
  });

  afterEach(function () {
    $httpBackend.verifyNoOutstandingExpectation();
    $httpBackend.verifyNoOutstandingRequest();
  });

  describe('Schema requests', function () {

    it('should request a schema', function () {
      inject(function (_$httpBackend_, $rootScope, $controller) {
        $httpBackend = _$httpBackend_;
        $httpBackend.whenGET('/api/schema/collection').respond({
          'name': {'path': 'name', 'instance': 'String', 'options': {'form': {'label': 'Organisation Name'}, 'list': true}}
        });
        scope = $rootScope.$new();
        ctrl = $controller('BaseCtrl', {$scope: scope, RoutingService});
        $httpBackend.flush();
      });
      expect(scope.formSchema.length).toBe(1);
    });

    it('should handle an invalid model', function () {
      inject(function (_$httpBackend_, $rootScope, $controller, $location) {
        $httpBackend = _$httpBackend_;
        $httpBackend.when('GET', '/api/schema/collection').respond(function () {
          return [404, 'Some error', {}];
        });
        scope = $rootScope.$new();
        ctrl = $controller('BaseCtrl', {$scope: scope, RoutingService});
        $httpBackend.flush();
        expect($location.path()).toBe('/404');
      });
    });

    it('should allow for override screens', function () {
      inject(function (_$httpBackend_, $rootScope, $controller) {
        $httpBackend = _$httpBackend_;
        $httpBackend.when('GET', '/api/schema/someModel/someForm').respond({
          'name': {'path': 'name', 'instance': 'String', 'options': {'form': {'label': 'Organisation Name'}, 'list': true}}
        });
        var RoutingService = {
          parsePathFunc: function () {
            return function  () {
              return {modelName: 'someModel', newRecord: true, formName: 'someForm'};
            };
          }
        };
        scope = $rootScope.$new();
        ctrl = $controller('BaseCtrl', {$scope: scope, RoutingService});
        $httpBackend.flush();
      });
    });
  });

  describe('converts model schema to form schema', function () {

    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $controller) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/collection').respond(
        {'name': {'instance': 'String'}, 'hide_me': {'instance': 'String', 'options': {'form': {'hidden': true}}}}
      );
      scope = $rootScope.$new();
      ctrl = $controller('BaseCtrl', {$scope: scope, RoutingService});
      $httpBackend.flush();
    }));

    it('can hide fields', function () {
      expect(scope.formSchema.length).toBe(1);
    });

  });

  describe('creates list schema from model schema', function () {

    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $controller) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/collection').respond(
        {'name': {'instance': 'String', options:{list:true}}, 'hide_me': {'instance': 'String', 'options': {list:true, 'form': {'hidden': true}}}}
      );
      scope = $rootScope.$new();
      ctrl = $controller('BaseCtrl', {$scope: scope, RoutingService});
      $httpBackend.flush();
    }));

    it('includes hidden fields', function () {
      expect(scope.listSchema.length).toBe(2);
    });

  });


  describe('handles references', function () {
    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $location, $controller) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/collection').respond({
        'textField': {'path': 'textField', 'instance': 'String', 'options': {'form': {'label': 'Organisation Name'}, 'list': true}},
        'lookupField': {'path': 'lookupField', 'instance': 'ObjectId', 'options': {'ref': 'Person', 'form': {'hidden': true}}},
        'arrayOfString': {'caster': {'instance': 'String'}, 'path': 'arrayOfString', 'options': {'type': [null]}},
        'arrayOfLookup': {
          'caster': {'path': null, 'instance': 'ObjectId', 'options': {}},
          'path': 'arrayOfLookup',
          'options': {'type': [null], 'ref': 'referral_format', 'form': {'label': 'Referral Format'}}
        }
      });
      $httpBackend.whenGET('/api/schema/referral_format').respond(
        {'description': {'path': 'description', 'instance': 'String', 'options': {'list': true}},
          'module': {'path': 'module', 'instance': 'String', 'options': {'form': {'hidden': true}}},
          '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}}}
      );
      $httpBackend.whenGET('/api/collection/3').respond({'textField': 'This is some text', 'lookupField': '123456789', 'arrayOfString': ['string', 'rope', 'cord'], 'arrayOfLookup': ['1', '2', '4']});
      $httpBackend.whenGET('/api/referral_format').respond(
        [
          {'description': 'Social services', 'module': 'anything', '_id': '1'},
          {'description': 'Continuing Health Care', 'module': 'anything', '_id': '2'},
          {'description': 'GP', 'module': 'anything', '_id': '3'},
          {'description': 'Website', 'module': 'anything', '_id': '4'}
        ]
      );
      $httpBackend.whenGET('/api/referral_format/listAll').respond(
        [
          {'id': '1', 'text': 'Social services' },
          {'id': '2', 'text': 'Continuing Health Care' },
          {'id': '3', 'text': 'GP', },
          {'id': '4', 'text': 'Website', }
        ]
      );
      $location.$$path = '/collection/3/edit';
      scope = $rootScope.$new();
      ctrl = $controller('BaseCtrl', {$scope: scope});
      $httpBackend.flush();
    }));

    it('puts options list in schema', function () {
      expect(scope.formSchema[2].options).toBe('f_arrayOfLookupOptions');
    });

    it('populates options list', function () {
      expect(scope['f_arrayOfLookupOptions'][0]).toBe('Continuing Health Care');
    });

    it('populates ids list', function () {
      expect(scope['f_arrayOfLookup_ids'][0]).toBe('2');
    });

  });

  describe('handles required fields', function () {

    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $location, $controller) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/collection').respond(
        {'surname': {'path': 'surname', 'instance': 'String', 'validators': [
          [null, 'required']
        ], 'options': {'required': true}, 'isRequired': true},
          'town': {'instance': 'String'}}
      );
      scope = $rootScope.$new();
      $location.$$path = '/collection/new';
      ctrl = $controller('BaseCtrl', {$scope: scope});
      $httpBackend.flush();
    }));

    it('creates correct elements', function () {
      expect(scope.formSchema.length).toBe(2);
      expect(scope.formSchema[0].hasOwnProperty('required')).toBe(true);
      expect(scope.formSchema[0].required).toBe(true);
      expect(scope.formSchema[1].hasOwnProperty('required')).toBe(false);
    });

  });

  describe('handles read only fields', function () {

    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $location, $controller) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/collection').respond(
        {'surname': {'path': 'surname', 'instance': 'String', 'options': {'readonly': true}},
          'town': {'instance': 'String'}}
      );
      scope = $rootScope.$new();
      $location.$$path = '/collection/new';
      ctrl = $controller('BaseCtrl', {$scope: scope});
      $httpBackend.flush();
    }));

    it('creates correct elements', function () {
      expect(scope.formSchema.length).toBe(2);
      expect(scope.formSchema[0].hasOwnProperty('readonly')).toBe(true);
      expect(scope.formSchema[0].readonly).toBe(true);
    });

  });

  describe('handles password field when unspecified', function () {

    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $location, $controller) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/collection').respond({
        'password': {'path': 'password', 'instance': 'String', 'options': {}, '$conditionalHandlers': {}},
        '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}, '$conditionalHandlers': {}}
      });
      scope = $rootScope.$new();
      $location.$$path = '/collection/new';
      ctrl = $controller('BaseCtrl', {$scope: scope});
      $httpBackend.flush();
    }));

    it('creates correct elements', function () {
      expect(scope.formSchema.length).toBe(1);
      expect(scope.formSchema[0].hasOwnProperty('type')).toBe(true);
      expect(scope.formSchema[0].type).toBe('password');
    });

  });

  describe('handles password field when unspecified and unrelated form options exist', function () {

    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $location, $controller) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/collection').respond({
        'sysUserData.password': {
          'path': 'sysUserData.password',
          'instance': 'String',
          'options': {'form': {'label': 'New Password', 'hidden': false}, 'default': ''},
          'defaultValue': '',
          '$conditionalHandlers': {}
        }
      });
      scope = $rootScope.$new();
      $location.$$path = '/collection/new';
      ctrl = $controller('BaseCtrl', {$scope: scope});
      $httpBackend.flush();
    }));

    it('creates correct elements', function () {
      expect(scope.formSchema.length).toBe(1);
      expect(scope.formSchema[0].hasOwnProperty('type')).toBe(true);
      expect(scope.formSchema[0].type).toBe('password');
    });

  });

  describe('confirm override of password field', function () {

    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $location, $controller) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/collection').respond({
        'password': {'path': 'password', 'instance': 'String', 'options': {'form': {'type': 'text'}}, '$conditionalHandlers': {}},
        '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}, '$conditionalHandlers': {}}
      });
      scope = $rootScope.$new();
      $location.$$path = '/collection/new';
      ctrl = $controller('BaseCtrl', {$scope: scope});
      $httpBackend.flush();
    }));

    it('creates correct elements', function () {
      expect(scope.formSchema.length).toBe(1);
      expect(scope.formSchema[0].hasOwnProperty('type')).toBe(true);
      expect(scope.formSchema[0].type).toBe('text');
    });

  });

  describe('confirm positive override of password field', function () {

    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $location, $controller) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/collection').respond(
        {'forename': {'path': 'forename', 'instance': 'String', 'options': {'list': true, 'index': true, 'form': {'type': 'password'}}, '_index': true, '$conditionalHandlers': {}}}
      );
      scope = $rootScope.$new();
      $location.$$path = '/collection/new';
      ctrl = $controller('BaseCtrl', {$scope: scope});
      $httpBackend.flush();
    }));

    it('creates correct elements', function () {
      expect(scope.formSchema.length).toBe(1);
      expect(scope.formSchema[0].hasOwnProperty('type')).toBe(true);
      expect(scope.formSchema[0].type).toBe('password');
    });

  });

  describe('confirm positive override of password field and name', function () {

    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $location, $controller) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/collection').respond({
        'secret': {'path': 'password', 'instance': 'String', 'options': {'form': {'type': 'password'}}, '$conditionalHandlers': {}},
        '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}, '$conditionalHandlers': {}}
      });
      scope = $rootScope.$new();
      scope['unitTesting'] = true;
      $location.$$path = '/collection/new';
      ctrl = $controller('BaseCtrl', {$scope: scope});
      $httpBackend.flush();
    }));

    it('creates correct elements', function () {
      expect(scope.formSchema.length).toBe(1);
      expect(scope.formSchema[0].hasOwnProperty('type')).toBe(true);
      expect(scope.formSchema[0].type).toBe('password');
    });

  });

  describe('converts models', function () {
    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $controller, $location, $timeout) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/collection').respond(
        {
          'textField': {'path': 'textField', 'instance': 'String', 'options': {'form': {'label': 'Organisation Name'}, 'list': true}},
          'hiddenField': {'path': 'lookupField', 'instance': 'ObjectId', 'options': {'ref': 'NotCalled', 'form': {'hidden': true}}},
          'lookupField': {'path': 'lookupField', 'instance': 'ObjectId', 'options': {'ref': 'Person'}},
          'arrayOfString': {'caster': {'instance': 'String'}, 'path': 'arrayOfString', 'options': {'type': [null]}},
          'arrayOfLookup': {
            'caster': {'path': null, 'instance': 'ObjectId', 'options': {}},
            'path': 'arrayOfLookup',
            'options': {'type': [null], 'ref': 'referral_format', 'form': {'label': 'Referral Format'}
            }
          },
          'arrayOfEnum': {
            'caster': {'path': 'arrayOfEnum', 'instance': 'String'},
            'path': 'arrayOfEnum',
            'options': {'type': [null], 'enum': ['Football', 'Hockey', 'Cricket']},
            '$conditionalHandlers': {}
          },
          'arrayOfEnumIn.SubDoc': {
            'caster': {'path': 'arrayOfEnumIn.SubDoc', 'instance': 'String'},
            'path': 'arrayOfEnumIn.SubDoc',
            'options': {'type': [null], 'enum': ['Ash', 'Birch', 'Chestnut']},
            '$conditionalHandlers': {}
          },
          '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}, '$conditionalHandlers': {}}
        });
      $httpBackend.whenGET('/api/schema/referral_format').respond(
        {'description': {'path': 'description', 'instance': 'String', 'options': {'list': true}},
          'module': {'path': 'module', 'instance': 'String', 'options': {'form': {'hidden': true}}},
          '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}}}
      );
      $httpBackend.whenGET('/api/schema/Person').respond(
        {'name': {'path': 'name', 'instance': 'String', 'options': {'list': true}},
          '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}}}
      );
      $httpBackend.whenGET('/api/Person').respond([
        {'name': 'John Smith', _id: 123456789},
        {'name': 'Alan Jones', _id: 123389}
      ]);
      $httpBackend.whenGET('/api/Person/listAll').respond([
        {id: 123456789, 'text': 'John Smith' },
        {id: 123389, 'text': 'Alan Jones'}
      ]);
      $httpBackend.whenGET('/api/collection/3').respond({
        'textField': 'This is some text',
        'lookupField': 123456789,
        'hiddenField': '12312',
        'arrayOfString': ['string', 'rope', 'cord'],
        'arrayOfLookup': ['1', '2', '4'],
        'arrayOfEnum': ['Football', 'Cricket'],
        'arrayOfEnumIn': {'SubDoc': ['Birch', 'Chestnut']}
      });
      $httpBackend.whenGET('/api/referral_format').respond(
        [
          {'description': 'Social services', 'module': 'anything', '_id': '1'},
          {'description': 'Continuing Health Care', 'module': 'anything', '_id': '2'},
          {'description': 'GP', 'module': 'anything', '_id': '3'},
          {'description': 'Website', 'module': 'anything', '_id': '4'}
        ]
      );
      $httpBackend.whenGET('/api/referral_format/listAll').respond(
        [
          { 'id': '1', 'text': 'Social services' },
          { 'id': '2', 'text': 'Continuing Health Care' },
          { 'id': '3', 'text': 'GP' },
          { 'id': '4', 'text': 'Website' }
        ]
      );
      $location.$$path = '/collection/3/edit';
      scope = $rootScope.$new();
      ctrl = $controller('BaseCtrl', {$scope: scope});
      $httpBackend.flush();
      $timeout.flush();
      $timeout.verifyNoPendingTasks();
    }));

    describe('mongo to front end', function () {

      it('converts lookup id to lookup', function () {
        expect(scope.record.lookupField).toEqual('John Smith');
      });

      it('converts string array to object array', function () {
        expect(scope.record.arrayOfString).toEqual([
          { x: 'string' },
          { x: 'rope' },
          { x: 'cord' }
        ]);
      });

      it('converts id array to list strings array', function () {
        expect(scope.record.arrayOfLookup).toEqual([
          { x: 'Social services' },
          { x: 'Continuing Health Care' },
          { x: 'Website' }
        ]);
      });

      it('converts enum array to object array', function () {
        expect(scope.record.arrayOfEnum).toEqual([
          { x: 'Football' },
          { x: 'Cricket' }
        ]);
      });

      it('converts enum array in subdoc to object array', function () {
        expect(scope.record.arrayOfEnumIn.SubDoc).toEqual([
          { x: 'Birch' },
          { x: 'Chestnut' }
        ]);
      });

    });

    describe('front end to mongo', function () {

      it('converts object array to string array', function () {
        scope.record.arrayOfString[2].x = 'ribbon';
        $httpBackend.when('POST', '/api/collection/3',
          {'textField': 'This is some text', 'lookupField': 123456789, 'hiddenField': '12312', 'arrayOfString': ['string', 'rope', 'ribbon'],
            'arrayOfLookup': ['1', '2', '4'], 'arrayOfEnum': ['Football', 'Cricket'], 'arrayOfEnumIn': {'SubDoc': ['Birch', 'Chestnut']}}
        ).respond(200, 'SUCCESS');
        scope.save();
        $httpBackend.flush();
      });

      it('converts object array to enum array', function () {
        scope.record.arrayOfEnum[1].x = 'Hockey';
        $httpBackend.when('POST', '/api/collection/3',
          {'textField': 'This is some text', 'lookupField': 123456789, 'hiddenField': '12312', 'arrayOfString': ['string', 'rope', 'cord'],
            'arrayOfLookup': ['1', '2', '4'], 'arrayOfEnum': ['Football', 'Hockey'], 'arrayOfEnumIn': {'SubDoc': ['Birch', 'Chestnut']}}
        ).respond(200, 'SUCCESS');
        scope.save();
        $httpBackend.flush();
      });

      it('converts object array in subdoc to enum array', function () {
        scope.record.arrayOfEnumIn.SubDoc[1].x = 'Ash';
        $httpBackend.when('POST', '/api/collection/3',
          {'textField': 'This is some text', 'lookupField': 123456789, 'hiddenField': '12312',
            'arrayOfString': ['string', 'rope', 'cord'], 'arrayOfLookup': ['1', '2', '4'], 'arrayOfEnum': ['Football', 'Cricket'],
            'arrayOfEnumIn': {'SubDoc': ['Birch', 'Ash']}}
        ).respond(200, 'SUCCESS');
        scope.save();
        $httpBackend.flush();
      });

    });

  });

  describe('handles complex models', function () {
    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $controller, $location) {
      $httpBackend = _$httpBackend_;

      $httpBackend.whenGET('/api/schema/collection').respond({
        'surname': {'path': 'surname', 'instance': 'String', 'options': {'list': {}}},
        'forename': {'path': 'forename', 'instance': 'String', 'options': {'list': true}},
        'address.street': {'path': 'address.street', 'instance': 'String', 'options': {}},
        'address.town': {'path': 'address.town', 'instance': 'String', 'options': {}},
        'studies.courses': {'schema': {
          'subject': {'path': 'subject', 'instance': 'String', 'options': {}},
          'grade': {'path': 'grade', 'instance': 'String', 'options': {}},
          'teachers': {'schema': {
            'teacher': {'path': 'teacher', 'instance': 'ObjectId', 'options': {'ref': 'teachers'}},
            'room': {'path': 'room', 'instance': 'Number', 'options': {}},
            '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}}
          }},
          '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}}
        }},
        'studies.exams': {
          'schema': {
            'subject': {'path': 'subject', 'instance': 'String', 'options': {}},
            'examDate': {'path': 'examDate', 'instance': 'Date', 'options': {}},
            'score': {'path': 'score', 'instance': 'Number', 'options': {}},
            'result': {'enumValues': ['distinction', 'merit', 'pass', 'fail'], 'path': 'result', 'instance': 'String', 'validators': [
              [null, 'enum']
            ], 'options': {'enum': ['distinction', 'merit', 'pass', 'fail']}},
            'grader': {'path': 'grader', 'instance': 'ObjectId', 'options': {'ref': 'teachers'}},
            '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}}
          }
        },
        'assistants': {'caster': {'path': null, 'instance': 'ObjectId', 'options': {'ref': 'assistants'}}, 'path': 'assistants', 'options': {'type': [
          {'ref': 'assistants'}
        ]}},
        '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}}
      });
      $httpBackend.whenGET('/api/schema/teachers').respond({
        'surname': {'path': 'surname', 'instance': 'String', 'validators': [[null, 'required']], 'options': {'required': true, 'list': {}}},
        'forename': {'path': 'forename', 'instance': 'String', 'options': {'list': true}},
        'address.line1': {'path': 'address.line1', 'instance': 'String', 'options': {'form': {'label': 'Address'}}},
        'address.line2': {'path': 'address.line2', 'instance': 'String', 'options': {'form': {'label': null}}},
        'address.line3': {'path': 'address.line3', 'instance': 'String', 'options': {'form': {'label': null}}},
        'address.town': {'path': 'address.town', 'instance': 'String', 'options': {'form': {'label': 'Town'}}},
        'address.postcode': {'path': 'address.postcode', 'instance': 'String', 'options': {'form': {'label': 'Postcode', 'help': 'Enter your postcode or zip code'}}},
        'weight': {'path': 'weight', 'instance': 'Number', 'options': {'form': {'label': 'Weight (lbs)'}}},
        'dateOfBirth': {'path': 'dateOfBirth', 'instance': 'Date', 'options': {}},
        'accepted': {'path': 'accepted', 'instance': 'boolean', 'options': {'form': {'helpInline': 'Did we take them?'}}},
        'interviewScore': {'path': 'interviewScore', 'instance': 'Number', 'options': {'form': {'hidden': true}}},
        'freeText': {'path': 'freeText', 'instance': 'String', 'options': {'form': {'type': 'textarea', 'rows': 5}}},
        '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}}
      });
      $httpBackend.whenGET('/api/schema/assistants').respond({
        'surname': {'path': 'surname', 'instance': 'String', 'validators': [[null, 'required']], 'options': {'required': true, 'list': {}}, 'isRequired': true},
        'forename': {'path': 'forename', 'instance': 'String', 'options': {'list': true}},
        'address.line1': {'path': 'address.line1', 'instance': 'String', 'options': {'form': {'label': 'Address'}}},
        'address.line2': {'path': 'address.line2', 'instance': 'String', 'options': {'form': {'label': null}}},
        'address.line3': {'path': 'address.line3', 'instance': 'String', 'options': {'form': {'label': null}}},
        'address.town': {'path': 'address.town', 'instance': 'String', 'options': {'form': {'label': 'Town'}}},
        'address.postcode': {'path': 'address.postcode', 'instance': 'String', 'options': {'form': {'label': 'Postcode', 'help': 'Enter your postcode or zip code'}}},
        'weight': {'path': 'weight', 'instance': 'Number', 'options': {'form': {'label': 'Weight (lbs)'}}},
        'dateOfBirth': {'path': 'dateOfBirth', 'instance': 'Date', 'options': {}},
        'accepted': {'path': 'accepted', 'instance': 'boolean', 'options': {'form': {'helpInline': 'Did we take them?'}}},
        'interviewScore': {'path': 'interviewScore', 'instance': 'Number', 'options': {'form': {'hidden': true}}},
        'freeText': {'path': 'freeText', 'instance': 'String', 'options': {'form': {'type': 'textarea', 'rows': 5}}},
        '_id': {'path': '_id', 'instance': 'ObjectId', 'setters': [null], 'options': {'auto': true}}
      });
      $httpBackend.whenGET('/api/collection/3').respond({'surname': 'Thompson', 'forename': 'Chris', 'address': {'street': '4 High Street', 'town': 'Bolton'},
        'studies': {
          'courses': [
            {'subject': 'French', 'grade': 'A', 'teachers': [
              {'teacher': 'Smithy', 'room': 1},
              {'teacher': 'Jenks', 'room': 3}
            ]},
            {'subject': 'German', 'grade': 'B', 'teachers': ['Smithy']}
          ],
          'exams': [
            {'subject': 'French', 'examDate': '2013-02-12T00:00:00.000Z', 'score': 56, 'result': 'pass', 'grader': 'Smithy'},
            {'subject': 'English', 'examDate': '2013-02-04T00:00:00.000Z', 'score': 56, 'result': 'pass', 'grader': 'Smithy'}
          ]
        }
      });
      $httpBackend.whenGET('/api/teachers').respond([
        {'_id': 'Smithy', 'forename': 'John', 'surname': 'Smith' },
        { 'surname': 'Jenkins', 'forename': 'Nicky', '_id': 'Jenks'}
      ]);
      $httpBackend.whenGET('/api/teachers/listAll').respond([
        { 'id': 'Smithy', 'text': 'Smith John' },
        { 'id': 'Jenks', 'text': 'Jenkins Nicky' }
      ]);
      $httpBackend.whenGET('/api/assistants').respond([
        {'_id': 'ASmithy', 'forename': 'John', 'surname': 'AsstSmith' },
        { 'surname': 'AsstJenkins', 'forename': 'Nicky', '_id': 'AJenks'}
      ]);
      $httpBackend.whenGET('/api/assistants/listAll').respond([
        { 'id': 'ASmithy', 'text': 'AsstSmith John' },
        { 'id': 'AJenks', 'text': 'AsstJenkins Nicky' }
      ]);
      scope = $rootScope.$new();
      $location.$$path = '/collection/3/edit';
      ctrl = $controller('BaseCtrl', {$scope: scope});
      $httpBackend.flush();
    }));

    describe('reading lookups', function () {
      it('sets up options', function () {
        expect(scope['f_studies_exams_graderOptions']).toEqual(['Jenkins Nicky', 'Smith John']);
        expect(scope['f_teachers_teacherOptions']).toEqual(['Jenkins Nicky', 'Smith John']);
        expect(scope['f_assistantsOptions']).toEqual(['AsstJenkins Nicky', 'AsstSmith John']);
      });
    });

  });

  describe('handles people in orgs with people', function () {
    var scope, ctrl;

    beforeEach(inject(function (_$httpBackend_, $rootScope, $controller, $location) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/person').respond({
        givenName: {
          enumValues: [ ],
          regExp: null,
          path: 'givenName',
          instance: 'String',
          validators: [ ],
          setters: [ ],
          getters: [ ],
          options: {
            list: true,
            form: {
              label: 'Forename'
            }
          },
          _index: null
        },
        familyName: {
          enumValues: [ ],
          regExp: null,
          path: 'familyName',
          instance: 'String',
          validators: [
            [
              null,
              'required'
            ]
          ],
          setters: [ ],
          getters: [ ],
          options: {
            required: true,
            list: true,
            form: {
              label: 'Surname'
            }
          },
          _index: null,
          isRequired: true
        },
        'appData.accessToOrgs': {
          'caster': {
            'path': null,
            'instance': 'ObjectId',
            'validators': [],
            'setters': [],
            'getters': [],
            'options': {
              'ref': 'organisation'
            },
            '_index': null
          },
          'path': 'appData.accessToOrgs',
          'validators': [],
          'setters': [],
          'getters': [],
          'options': {
            'type': [
              {
                'ref': 'organisation'
              }
            ],
            'form': {'label': 'Organisations'}
          }
        },
        _id: {
          path: '_id',
          instance: 'ObjectId',
          validators: [ ],
          setters: [
            null
          ],
          getters: [ ],
          options: {
            auto: true
          },
          _index: null
        }
      });
      $httpBackend.whenGET('/api/schema/organisation').respond({
        name: {
          enumValues: [ ],
          regExp: null,
          path: 'name',
          instance: 'String',
          validators: [ ],
          setters: [ ],
          getters: [ ],
          options: {
            form: {
              label: 'Organisation Name'
            },
            list: true
          },
          _index: null
        },
        accountContact: {
          path: 'accountContact',
          instance: 'ObjectId',
          validators: [ ],
          setters: [ ],
          getters: [ ],
          options: {
            ref: 'person',
            form: {
              hidden: true
            }
          },
          _index: null
        }
      });
      $httpBackend.whenGET('/api/organisation').respond([
        {
          _id: '5',
          name: 'Tesco'
        },
        {
          _id: '6',
          name: 'Sainsbury'
        }
      ]);
      $httpBackend.whenGET('/api/organisation/listAll').respond([
        {
          id: '5',
          text: 'Tesco'
        },
        {
          id: '6',
          text: 'Sainsbury'
        }
      ]);
      $location.$$path = '/person/new';
      scope = $rootScope.$new();
      ctrl = $controller('BaseCtrl', {$scope: scope});
      $httpBackend.flush();
    }));

    it('handles circularity', function () {
      expect(scope['f_appData_accessToOrgsOptions']).toEqual([ 'Sainsbury', 'Tesco' ]);
    });

    it('converts lookups in subDocs', function () {
      scope.record = {'familyName': 'Chapman', 'givenName': 'Mark', 'appData': {'accessToOrgs': [
        {'x': 'Tesco'}
      ]}};
      $httpBackend.when('POST', '/api/person/new', {'familyName': 'Chapman', 'givenName': 'Mark', 'appData': {'accessToOrgs': ['5']}}).respond(200, 'SUCCESS');
      scope.save();
      $httpBackend.flush();
    });

  });

  describe('error message handling', function () {

    it('generates an error message', function () {
      inject(function (_$httpBackend_, $rootScope, $controller) {
        $httpBackend = _$httpBackend_;
        $httpBackend.whenGET('/api/schema/collection').respond({'name': {'path': 'name', 'instance': 'String', 'options': {'form': {'label': 'Organisation Name'}, 'list': true}}});
        scope = $rootScope.$new();
        ctrl = $controller('BaseCtrl', {$scope: scope, RoutingService});
        scope.record = {'familyName': 'Chapman', 'givenName': 'Mark'};
        $httpBackend.when('POST', '/api/collection/new', {'familyName': 'Chapman', 'givenName': 'Mark'}).respond(400, {message: 'There is some kind of error', status: 'err'});
        scope.save();
        $httpBackend.flush();
        expect(scope.alertTitle).toEqual('Error!');
        expect(scope.alertType).toEqual('error');
        expect(scope.errorMessage.toString()).toEqual('There is some kind of error');
      });
    });

    describe('message types', function () {

      beforeEach(function () {
        inject(function (_$httpBackend_, $rootScope, $controller) {
          $httpBackend = _$httpBackend_;
          $httpBackend.whenGET('/api/schema/collection').respond({'name': {'path': 'name', 'instance': 'String'}});
          scope = $rootScope.$new();
          ctrl = $controller('BaseCtrl', {$scope: scope, RoutingService});
          $httpBackend.flush();
        });
      });

      afterEach(function () {
        scope.dismissError();
      });

      it('defaults to error', function () {
        scope.showError('Something broke');
        expect(scope.alertType).toEqual('error');
        expect(scope.alertTitle).toEqual('Error!');
      });

      it('treats an unknown type as error', function () {
        scope.showError('Something broke', 'Oops', 'catastrophe');
        expect(scope.alertType).toEqual('error');
        expect(scope.alertTitle).toEqual('Oops');
      });

      it('uses a default title for each type', function () {
        var titles = {warning: 'Warning', info: 'Information', success: 'Success'};
        Object.keys(titles).forEach(function (type) {
          scope.showError('Message', undefined, type);
          expect(scope.alertType).toEqual(type);
          expect(scope.alertTitle).toEqual(titles[type]);
          scope.dismissError();
        });
      });

      it('leaves the request headers and body out of a failed $http response', function () {
        scope.showError({
          data: null,
          status: 0,
          config: {
            method: 'POST',
            url: '/api/login',
            headers: {Authorization: 'Bearer secret-token'},
            data: {password: 'secret-password'}
          },
          statusText: ''
        });
        expect(scope.errorMessage).not.toContain('secret-token');
        expect(scope.errorMessage).not.toContain('secret-password');
        expect(scope.errorMessage).toContain('/api/login');
      });

      it('passes the type through the showErrorMessage event', function () {
        scope.$broadcast('showErrorMessage', {title: 'Saved', body: 'All done', type: 'success'});
        expect(scope.alertType).toEqual('success');
        expect(scope.alertTitle).toEqual('Saved');
      });

      it('keeps the more severe type when messages are combined', function () {
        scope.showError('First', 'Note', 'info');
        scope.showError('Second', 'Careful', 'warning');
        expect(scope.alertType).toEqual('warning');
        scope.showError('Third', 'Done', 'success');
        expect(scope.alertType).toEqual('warning');
        expect(scope.errorMessage.toString()).toContain('First');
        expect(scope.errorMessage.toString()).toContain('Third');
      });

      it('clears the type on dismissal', function () {
        scope.showError('Message', 'Note', 'info');
        scope.dismissError();
        expect(scope.alertType).toBeUndefined();
        scope.showError('Message');
        expect(scope.alertType).toEqual('error');
      });

    });

  });

  describe('extracts custom directives from schemas', function () {

    it('extracts custom directives from schemas', function () {
      inject(function (_$httpBackend_, $rootScope, $controller) {
        $httpBackend = _$httpBackend_;
        $httpBackend.whenGET('/api/schema/collection').respond({'email': {'path': 'email', 'instance': 'String', 'options': {'form': {'directive': 'email-field'}}, '$conditionalHandlers': {}}});
        scope = $rootScope.$new();
        ctrl = $controller('BaseCtrl', {$scope: scope, RoutingService});
        $httpBackend.flush();
      });

      expect(scope.formSchema[0].directive).toBe('email-field');
    });
  });

  describe('deletion confirmation modal', function () {

    var $scope;
    var $modal;
    var provider;
    var deferred;
    var RoutingService = {
      parsePathFunc: function () {
        return function  () {
          return {modelName: 'collection', newRecord: false, id: 125};
        };
      },
      redirectTo: function () {
        return function (path) {
          void(path);
        };
      }
    };


    beforeEach(function () {
      module(function ($uibModalProvider) {
        provider = $uibModalProvider;
      });
      inject(function (_$httpBackend_, $rootScope, $controller, _$uibModal_, $q) {
        $modal = _$uibModal_;
        $httpBackend = _$httpBackend_;
        $httpBackend.whenGET('/api/schema/collection').respond({'name': {'path': 'name', 'instance': 'String', 'options': {'form': {'label': 'Organisation Name'}, 'list': true}}});
        $httpBackend.whenGET('/api/collection/125').respond({'name': 'Alan'});
        $scope = $rootScope.$new();
        ctrl = $controller('BaseCtrl', {
          $scope: $scope,
          $modal: $modal,
          RoutingService
        });

        deferred = $q.defer();
        var fakeModal = {result: deferred.promise};
        spyOn($modal, 'open').and.returnValue(fakeModal);

        $scope.record._id = 1;
      });
    });

    it('provider service should be injected', function () {
      $httpBackend.flush();
      expect(provider).toBeDefined();
    });

    it('modal service should be injected', function () {
      $httpBackend.flush();
      expect($modal).toBeDefined();
    });

    it('modal messageBox should be defined', function () {

      $scope.deleteClick();
      $httpBackend.flush();
      expect($modal.open).toHaveBeenCalled();
    });

    it('should not delete when No is clicked', function () {
      $scope.deleteClick();
      deferred.resolve(false);    // Same as clicking on Yes
      $httpBackend.flush();
    });

    it('send a delete request when yes is clicked', function () {
      $httpBackend.when('DELETE', '/api/collection/125').respond(200, 'SUCCESS');
      $httpBackend.expectDELETE('/api/collection/125');
      $scope.deleteClick();
      deferred.resolve(true);    // Same as clicking on Yes
      $httpBackend.flush();
    });

  });

});

