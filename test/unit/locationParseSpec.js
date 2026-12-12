'use strict';

describe('Location parsing', function () {

  beforeEach(angular.mock.module('formsAngular'));

  describe('$locationParse', function () {
    it('should parse model/id/edit', inject(function (RoutingService) {
      var parsedObject = RoutingService.parsePathFunc()('/b_using_options/5194c43185810b1e947cd8c2/edit');
      expect(parsedObject.modelName).toBe('b_using_options');
      expect(parsedObject.id).toBe('5194c43185810b1e947cd8c2');
      expect(parsedObject.newRecord).toBe(false);
      expect(parsedObject.formName).toBe(undefined);
    }));

    it('should parse model/new', inject(function (RoutingService) {
      var parsedObject = RoutingService.parsePathFunc()('/mymodel/new');
      expect(parsedObject.modelName).toBe('mymodel');
      expect(parsedObject.id).toBe(undefined);
      expect(parsedObject.newRecord).toBe(true);
      expect(parsedObject.formName).toBe(undefined);
    }));

    it('should parse model', inject(function (RoutingService) {
      var parsedObject = RoutingService.parsePathFunc()('/mymodel');
      expect(parsedObject.modelName).toBe('mymodel');
      expect(parsedObject.id).toBe(undefined);
      expect(parsedObject.newRecord).toBe(false);
      expect(parsedObject.formName).toBe(undefined);
    }));

    it('should parse model/form/id/edit', inject(function (RoutingService) {
      var parsedObject = RoutingService.parsePathFunc()('/b_using_options/myform/5194c43185810b1e947cd8c2/edit');
      expect(parsedObject.modelName).toBe('b_using_options');
      expect(parsedObject.id).toBe('5194c43185810b1e947cd8c2');
      expect(parsedObject.newRecord).toBe(false);
      expect(parsedObject.formName).toBe('myform');
    }));

    it('should parse model/form/new', inject(function (RoutingService) {
      var parsedObject = RoutingService.parsePathFunc()('/mymodel/myform/new');
      expect(parsedObject.modelName).toBe('mymodel');
      expect(parsedObject.id).toBe(undefined);
      expect(parsedObject.newRecord).toBe(true);
      expect(parsedObject.formName).toBe('myform');
    }));

    it('should parse model/form', inject(function (RoutingService) {
      var parsedObject = RoutingService.parsePathFunc()('/mymodel/myform');
      expect(parsedObject.modelName).toBe('mymodel');
      expect(parsedObject.id).toBe(undefined);
      expect(parsedObject.newRecord).toBe(false);
      expect(parsedObject.formName).toBe('myform');
    }));

    it('should parse model/form/id/edit/tab', inject(function (RoutingService) {
      var parsedObject = RoutingService.parsePathFunc()('/b_using_options/myform/5194c43185810b1e947cd8c2/edit/Main');
      expect(parsedObject.modelName).toBe('b_using_options');
      expect(parsedObject.id).toBe('5194c43185810b1e947cd8c2');
      expect(parsedObject.newRecord).toBe(false);
      expect(parsedObject.formName).toBe('myform');
      expect(parsedObject.tab).toBe('Main');
    }));

  });

  describe('$locationParse with registered actions', function () {
    beforeEach(angular.mock.module('formsAngular', function (RoutingServiceProvider) {
      RoutingServiceProvider.registerAction('changes');
    }));

    it('should parse model/form/id/changes', inject(function (RoutingService) {
      var parsedObject = RoutingService.parsePathFunc()('/b_using_options/myform/5194c43185810b1e947cd8c2/changes');
      expect(parsedObject.modelName).toBe('b_using_options');
      expect(parsedObject.id).toBe('5194c43185810b1e947cd8c2');
      expect(parsedObject.newRecord).toBe(false);
      expect(parsedObject.formName).toBe('myform');
      expect(parsedObject.tab).toBe(undefined);
    }));

    it('should prefer /:action/:tab over /:action when tab name matches a registered action', inject(function (RoutingService) {
      var parsedObject = RoutingService.parsePathFunc()('/b_using_options/myform/5194c43185810b1e947cd8c2/edit/changes');
      expect(parsedObject.modelName).toBe('b_using_options');
      expect(parsedObject.id).toBe('5194c43185810b1e947cd8c2');
      expect(parsedObject.newRecord).toBe(false);
      expect(parsedObject.formName).toBe('myform');
      expect(parsedObject.tab).toBe('changes');
    }));

  });

});
