/* APIs used by the field instruments on Android 9's factory WebView. */
(function () {
  if (typeof window.globalThis === 'undefined') window.globalThis = window;
  if (!Object.hasOwn) Object.hasOwn = function (value, key) {
    return Object.prototype.hasOwnProperty.call(value, key);
  };
  if (!Object.fromEntries) Object.fromEntries = function (pairs) {
    var result = {};
    for (var pair of pairs) Object.defineProperty(result, pair[0], {
      value: pair[1], enumerable: true, writable: true, configurable: true
    });
    return result;
  };
  if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', { configurable: true,
    writable: true, value: function (index) {return this[index < 0 ? this.length + index : index];} });
  if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = function () {
    while (this.firstChild) this.removeChild(this.firstChild);
    this.append.apply(this, arguments);
  };
})();
