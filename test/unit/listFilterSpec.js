'use strict';

describe('List Find filter', function () {
  var $httpBackend;
  var scope;
  var RoutingService = {
    parsePathFunc: function () {
      return function () {
        return { modelName: 'person', newRecord: false };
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

  it('sends q query parameter when listFilter changes and resets pagination', function () {
    inject(function (_$httpBackend_, $rootScope, $controller) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/person').respond({
        surname: { path: 'surname', instance: 'String', options: { list: true } },
        forename: { path: 'forename', instance: 'String', options: { list: true } }
      });

      scope = $rootScope.$new();
      $controller('BaseCtrl', { $scope: scope, RoutingService: RoutingService });
      $httpBackend.flush();

      $httpBackend.expectGET('/api/person/listAll?l=60&s=0&c=false').respond([
        { _id: '1', surname: 'Smith', forename: 'John' },
        { _id: '2', surname: 'Jones', forename: 'Jane' }
      ]);
      scope.scrollTheList();
      $httpBackend.flush();
      expect(scope.recordList.length).toBe(2);
      expect(scope.pagesLoaded).toBe(1);

      // Apply Find filter
      $httpBackend.expectGET('/api/person/listAll?l=60&s=0&c=false&q=jane').respond([
        { _id: '2', surname: 'Jones', forename: 'Jane' }
      ]);
      scope.listFilter = 'jane';
      scope.$digest();
      $httpBackend.flush();

      expect(scope.recordList.length).toBe(1);
      expect(scope.recordList[0].forename).toBe('Jane');
      expect(scope.pagesLoaded).toBe(1);

      // Clear Find filter
      $httpBackend.expectGET('/api/person/listAll?l=60&s=0&c=false').respond([
        { _id: '1', surname: 'Smith', forename: 'John' },
        { _id: '2', surname: 'Jones', forename: 'Jane' }
      ]);
      scope.listFilter = '';
      scope.$digest();
      $httpBackend.flush();

      expect(scope.recordList.length).toBe(2);
    });
  });

  it('URL-encodes special characters in listFilter', function () {
    inject(function (_$httpBackend_, $rootScope, $controller) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('/api/schema/person').respond({
        surname: { path: 'surname', instance: 'String', options: { list: true } }
      });

      scope = $rootScope.$new();
      $controller('BaseCtrl', { $scope: scope, RoutingService: RoutingService });
      $httpBackend.flush();

      $httpBackend.expectGET('/api/person/listAll?l=60&s=0&c=false&q=a%26b%2Bc').respond([]);
      scope.listFilter = 'a&b+c';
      scope.$digest();
      $httpBackend.flush();

      expect(scope.recordList.length).toBe(0);
    });
  });
});
