// @name Response stream-body Polyfill (best-effort)
(function () {
  "use strict";
  var global = typeof window !== "undefined" ? window : null;
  if (!global || typeof global.Response !== "function") return;
  if (global.__internalUserscriptsResponseStreamPolyfill) return;
  var Native = global.Response;

  function drain(stream) {
    var reader = stream.getReader(), parts = [], total = 0;
    function step() {
      return reader.read().then(function (r) {
        if (r.done) {
          var out = new global.Uint8Array(total), off = 0;
          for (var i = 0; i < parts.length; i++) { out.set(parts[i], off); off += parts[i].byteLength; }
          return out;
        }
        var c = r.value instanceof global.Uint8Array ? r.value : new global.Uint8Array(r.value);
        parts.push(c);
        total += c.byteLength;
        return step();
      });
    }
    return step();
  }

  function ResponseShim(body, init) {
    var isStream = body && typeof body.getReader === "function";
    var res = isStream ? new Native(null, init) : new Native(body, init);
    if (isStream) {
      var bytes = drain(body);
      res.arrayBuffer = function () {
        return bytes.then(function (u8) { return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength); });
      };
      res.text = function () {
        return bytes.then(function (u8) { return new global.TextDecoder().decode(u8); });
      };
      res.json = function () { return res.text().then(function (t) { return JSON.parse(t); }); };
      res.blob = function () { return bytes.then(function (u8) { return new global.Blob([u8]); }); };
    }
    return res;
  }

  ResponseShim.prototype = Native.prototype;
  ResponseShim.error = Native.error;
  ResponseShim.redirect = Native.redirect;
  global.Response = ResponseShim;
  try { global.__internalUserscriptsResponseStreamPolyfill = true; } catch (e) {}
})();