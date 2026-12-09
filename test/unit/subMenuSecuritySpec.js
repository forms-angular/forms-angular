'use strict';

// FD14352 (Plait): items in a context-menu sub-menu used to be drawn without the security attributes that top-level
// items get, so the host app's rules couldn't hide or disable one of them, and "identify page elements" reported the
// sub-menu's id when hovering any item in it.
describe('Context menu sub-menu security', function () {

  var saved = {};
  var settings = {
    elemSecurityFuncBinding: 'one-time',
    hiddenSecurityFuncName: 'testHidden',
    disabledSecurityFuncName: 'testDisabled',
    hideableAttr: 'hideable',
    disableableAttr: 'disableable'
  };

  beforeEach(function () {
    Object.keys(settings).forEach(function (k) {
      saved[k] = formsAngular[k];
      formsAngular[k] = settings[k];
    });
    angular.mock.module('formsAngular');
  });

  afterEach(function () {
    Object.keys(saved).forEach(function (k) {
      if (saved[k] === undefined) {
        delete formsAngular[k];
      } else {
        formsAngular[k] = saved[k];
      }
    });
  });

  function render() {
    var result;
    inject(function ($compile, $rootScope) {
      $rootScope.testHidden = function () { return false; };
      $rootScope.testDisabled = function () { return ''; };
      var scope = $rootScope.$new();
      scope.isSecurelyHidden = function (id) { return id === 'hiddenItem'; };
      scope.isSecurelyDisabled = function (id) { return id === 'disabledItem'; };
      scope.choice = {
        id: 'reportsSubMenu',
        text: 'Reports',
        items: [
          {id: 'plainItem', text: 'Plain', fn: function () {}},
          {id: 'hiddenItem', text: 'Hidden', fn: function () {}},
          {id: 'disabledItem', text: 'Disabled', fn: function () {}},
          {id: 'appHiddenItem', text: 'App hidden', fn: function () {}, isHidden: function () { return true; }},
          {id: 'appDisabledItem', text: 'App disabled', fn: function () {}, isDisabled: function () { return true; }}
        ]
      };
      var elem = angular.element('<ul><li id="reportsSubMenu"><drop-down-sub-menu></drop-down-sub-menu></li></ul>');
      $compile(elem)(scope);
      scope.$digest();
      result = elem;
    });
    return result;
  }

  function item(elem, id) {
    return elem[0].querySelector('#' + id);
  }

  it('leaves out an item the security rules hide', function () {
    var elem = render();
    expect(item(elem, 'plainItem')).not.toBeNull();
    expect(item(elem, 'hiddenItem')).toBeNull();
  });

  it('disables an item the security rules disable', function () {
    var elem = render();
    expect(item(elem, 'disabledItem').classList.contains('disabled')).toBe(true);
    expect(item(elem, 'plainItem').classList.contains('disabled')).toBe(false);
  });

  it("honours an item's own isHidden and isDisabled", function () {
    var elem = render();
    expect(item(elem, 'appHiddenItem').classList.contains('ng-hide')).toBe(true);
    expect(item(elem, 'appDisabledItem').classList.contains('disabled')).toBe(true);
  });

  it('marks each item with its own id for element identification', function () {
    var elem = render();
    var li = item(elem, 'plainItem');
    expect(li.hasAttribute('hideable')).toBe(true);
    expect(li.hasAttribute('disableable')).toBe(true);
  });
});
