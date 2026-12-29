(function () {
  'use strict';
  function connect(event) {
    if (event.source !== null || event.data !== 'farm-native-ready' || !event.ports || event.ports.length !== 1) return;
    window.removeEventListener('message', connect);
    const port = event.ports[0];
    let timer = null, restoring = false;
    function showStatus(message, error) {
      App.androidBackupStatus = message;
      if (error) App.toast(message);
      if (App.S && /^#\/app(?:\/|$)/.test(location.hash)) App.ui.render();
    }
    function backup() {
      clearTimeout(timer);
      if (!App.S || !App.androidBackupReady || App.androidBackupDisabled) return;
      try {
        const copy = JSON.parse(JSON.stringify(App.S));
        if (copy.settings) {
          copy.settings.pinHash = '';
          copy.settings.gist = { id: '', token: '', auto: false };
          copy.settings.bgLocal = false;
        }
        port.postMessage(JSON.stringify({ type: 'backup', text: JSON.stringify(copy) }));
      } catch (error) { showStatus('Could not prepare Android backup: ' + error.message, true); }
    }
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(backup, 500);
    }
    const save = App.save;
    App.save = function () { const result = save.apply(this, arguments); schedule(); return result; };
    const start = App.start;
    App.start = function () {
      if (!App.S && App.androidBackupData && !confirm('Starting a new farm will replace the available Android backup on this phone. Continue?')) return;
      App.androidBackupData = null;
      const result = start.apply(this, arguments);
      schedule();
      return result;
    };
    const importJson = App.importJson;
    App.importJson = function () {
      if (!restoring && !App.S && App.androidBackupData && !confirm('Importing this file will replace the available Android backup on this phone. Continue?')) throw new Error('Import cancelled');
      const result = importJson.apply(this, arguments);
      App.androidBackupData = null;
      schedule();
      return result;
    };
    const syncNow = App.syncNow;
    App.syncNow = async function () {
      const result = await syncNow.apply(this, arguments);
      schedule();
      return result;
    };
    App.ui.actions.androidRestore = function () {
      if (!App.androidBackupData) { App.toast('No Android backup is available'); return; }
      if (!confirm('Restore the Android backup on this phone? It will replace the current farm data.')) return;
      try {
        restoring = true;
        App.importJson(App.androidBackupData);
        App.ui.boot();
        App.toast('Android backup restored');
      } catch (error) { App.toast('Could not restore Android backup: ' + error.message); }
      finally { restoring = false; }
    };
    port.onmessage = function (message) {
      try {
        const data = JSON.parse(message.data);
        if (data.type === 'ready') {
          if (data.text) {
            const state = JSON.parse(data.text);
            if (!state || !state.fin || !state.ops) throw new Error('Invalid Android backup');
            if (!App.S) App.androidBackupData = data.text;
          }
          App.androidBackupReady = true;
          if (App.S) schedule(); else App.ui.welcome();
        } else if (data.type === 'backup-status') {
          showStatus(data.status, data.error);
          if (data.error && !App.androidBackupReady) {
            App.androidBackupUnavailable = true;
            if (!App.S) App.ui.welcome();
          }
        }
      } catch (error) {
        App.androidBackupUnavailable = true;
        showStatus('Could not read Android backup: ' + error.message, true);
        if (!App.S) App.ui.welcome();
      }
    };
    document.addEventListener('visibilitychange', function () { if (document.hidden) backup(); });
    App.download = function (name, text, type) {
      port.postMessage(JSON.stringify({ type: 'export', name: name, text: text, mime: type || 'application/json' }));
    };
  }
  window.addEventListener('message', connect);
})();
