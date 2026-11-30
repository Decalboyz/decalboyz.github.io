// Loads Firebase only when firebase-config.js has a real apiKey.
// window.dbReady resolves to a Firestore instance, or null if not set up.
(function(){
  var cfg = window.DECALBOYZ_FIREBASE || {};
  var V = '10.12.2', base = 'https://cdn.jsdelivr.net/npm/firebase@' + V + '/';
  function load(src){return new Promise(function(ok,bad){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=bad;document.head.appendChild(s);});}
  window.fbEnabled = !!cfg.apiKey;
  window.dbReady = !cfg.apiKey ? Promise.resolve(null) :
    load(base+'firebase-app-compat.js')
      .then(function(){return Promise.all([load(base+'firebase-firestore-compat.js'), window.NEED_AUTH ? load(base+'firebase-auth-compat.js') : 0]);})
      .then(function(){ if(!firebase.apps.length) firebase.initializeApp(cfg); return firebase.firestore(); })
      .catch(function(e){ console.warn('Firebase not loaded', e); return null; });
})();
