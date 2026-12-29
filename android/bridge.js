(function () {
  'use strict';
  function connect(event) {
    if (event.source !== null || event.data !== 'farm-native-ready' || !event.ports || event.ports.length !== 1) return;
    window.removeEventListener('message', connect);
    const port = event.ports[0];
    App.download = function (name, text, type) {
      port.postMessage(JSON.stringify({ type: 'export', name: name, text: text, mime: type || 'application/json' }));
    };
  }
  window.addEventListener('message', connect);
})();
