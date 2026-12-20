/* ============================================================
   채아 게임 공통 보석·하트 지갑 (Chaea Wallet)
   - 런처(/) · 두뇌 게임(/quiz/) · 방꾸미기(/play/) · 피아노(/piano/)가
     같은 origin(localStorage)에서 같은 키로 하트·보석을 주고받는다.
   - 저장 키: chaea_wallet_hearts, chaea_wallet_gems
   - 기존 게임별 점수는 게임마다 딱 한 번만(chaea_migrated_<게임>) 더해 준다.
   ============================================================ */
(function () {
  'use strict';

  var HEARTS_KEY = 'chaea_wallet_hearts';
  var GEMS_KEY = 'chaea_wallet_gems';

  function readInt(key) {
    try {
      var raw = localStorage.getItem(key);
      if (raw === null || raw === '') return 0;
      var n = Number(raw);
      return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
    } catch (e) { return 0; }
  }

  function writeInt(key, v) {
    try { localStorage.setItem(key, String(Math.max(0, Math.floor(v)))); } catch (e) {}
  }

  function notify() {
    try { window.dispatchEvent(new CustomEvent('chaea-wallet-change')); } catch (e) {}
  }

  var Wallet = {
    HEARTS_KEY: HEARTS_KEY,
    GEMS_KEY: GEMS_KEY,

    hearts: function () { return readInt(HEARTS_KEY); },
    gems: function () { return readInt(GEMS_KEY); },
    snapshot: function () { return { hearts: readInt(HEARTS_KEY), gems: readInt(GEMS_KEY) }; },

    /* 보상 적립 — 즉시 공통 지갑에 더한다 */
    addHearts: function (n) {
      n = Math.floor(Number(n) || 0);
      if (!n) return readInt(HEARTS_KEY);
      var v = Math.max(0, readInt(HEARTS_KEY) + n);
      writeInt(HEARTS_KEY, v);
      notify();
      return v;
    },
    addGems: function (n) {
      n = Math.floor(Number(n) || 0);
      if (!n) return readInt(GEMS_KEY);
      var v = Math.max(0, readInt(GEMS_KEY) + n);
      writeInt(GEMS_KEY, v);
      notify();
      return v;
    },
    add: function (heartsDelta, gemsDelta) {
      var h = Math.floor(Number(heartsDelta) || 0);
      var g = Math.floor(Number(gemsDelta) || 0);
      if (h) writeInt(HEARTS_KEY, Math.max(0, readInt(HEARTS_KEY) + h));
      if (g) writeInt(GEMS_KEY, Math.max(0, readInt(GEMS_KEY) + g));
      if (h || g) notify();
      return { hearts: readInt(HEARTS_KEY), gems: readInt(GEMS_KEY) };
    },

    canAfford: function (heartsCost, gemsCost) {
      return readInt(HEARTS_KEY) >= (Math.floor(Number(heartsCost) || 0)) &&
             readInt(GEMS_KEY) >= (Math.floor(Number(gemsCost) || 0));
    },

    /* 잔액이 충분할 때만 차감. 성공하면 true */
    spend: function (heartsCost, gemsCost) {
      var hc = Math.max(0, Math.floor(Number(heartsCost) || 0));
      var gc = Math.max(0, Math.floor(Number(gemsCost) || 0));
      var h = readInt(HEARTS_KEY);
      var g = readInt(GEMS_KEY);
      if (h < hc || g < gc) return false;
      writeInt(HEARTS_KEY, h - hc);
      writeInt(GEMS_KEY, g - gc);
      notify();
      return true;
    },

    /* 기존 게임에 이미 쌓여 있던 점수를 공통 지갑에 '한 번만' 더한다.
       - 다른 게임 잔액은 건드리지 않고 더하기만 한다(덮어쓰기 금지).
       - 가드 키: chaea_migrated_<source> */
    migrate: function (source, localHearts, localGems) {
      var flag = 'chaea_migrated_' + source;
      try {
        if (localStorage.getItem(flag) === '1') return false;
      } catch (e) { return false; }
      var h = Math.max(0, Math.floor(Number(localHearts) || 0));
      var g = Math.max(0, Math.floor(Number(localGems) || 0));
      if (h) writeInt(HEARTS_KEY, readInt(HEARTS_KEY) + h);
      if (g) writeInt(GEMS_KEY, readInt(GEMS_KEY) + g);
      try { localStorage.setItem(flag, '1'); } catch (e) {}
      if (h || g) notify();
      return true;
    },

    /* 잔액이 바뀌면 알려 준다: storage(다른 탭·다른 게임) + visibilitychange + pageshow + focus */
    subscribe: function (cb) {
      var run = function () {
        try { cb(Wallet.snapshot()); } catch (e) {}
      };
      window.addEventListener('storage', function (e) {
        if (!e || e.key === null || e.key === HEARTS_KEY || e.key === GEMS_KEY) run();
      });
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) run();
      });
      window.addEventListener('pageshow', run);
      window.addEventListener('focus', run);
      window.addEventListener('chaea-wallet-change', run);
      run();
      return run;
    }
  };

  window.ChaeaWallet = Wallet;
})();
