/* ============================================================
   채아 게임 공통 하트 지갑 (Chaea Wallet) — v10: 하트 하나로 통일
   - 런처(/) · 두뇌 게임(/quiz/) · 방꾸미기(/play/) · 피아노(/piano/)가
     같은 origin(localStorage)에서 같은 키(chaea_wallet_hearts)로 하트를 주고받는다.
   - v10 부터 화폐는 '하트' 하나뿐이다.
     예전에 따로 있던 보석 잔액(chaea_wallet_gems)은 처음 한 번만
     하트로 1:1 합산하고(플래그: chaea_wallet_gems_merged), 이후에는 보석 키를 쓰지 않는다.
   - 기존 게임별 점수는 게임마다 딱 한 번만(chaea_migrated_<게임>) 더해 준다.
   ============================================================ */
(function () {
  'use strict';

  var HEARTS_KEY = 'chaea_wallet_hearts';
  var GEMS_KEY = 'chaea_wallet_gems';            // 예전 보석 키 (이제는 합산용으로만 읽는다)
  var GEMS_MERGE_FLAG = 'chaea_wallet_gems_merged';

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

  /* v10 일회성 마이그레이션: 예전 보석 잔액을 하트로 1:1 합산.
     두 번 실행돼도(플래그) 중복 합산되지 않는다. */
  function mergeGemsIntoHeartsOnce() {
    try {
      if (localStorage.getItem(GEMS_MERGE_FLAG) === '1') return false;
    } catch (e) { return false; }
    var g = readInt(GEMS_KEY);
    if (g > 0) writeInt(HEARTS_KEY, readInt(HEARTS_KEY) + g);
    try { localStorage.removeItem(GEMS_KEY); } catch (e) {}
    try { localStorage.setItem(GEMS_MERGE_FLAG, '1'); } catch (e) {}
    if (g > 0) notify();
    return true;
  }
  mergeGemsIntoHeartsOnce();

  var Wallet = {
    HEARTS_KEY: HEARTS_KEY,
    GEMS_KEY: GEMS_KEY,

    hearts: function () { return readInt(HEARTS_KEY); },
    gems: function () { return 0; },   // 화폐는 이제 하트 하나뿐
    snapshot: function () { return { hearts: readInt(HEARTS_KEY) }; },

    /* 보상 적립 — 즉시 공통 지갑에 더한다 */
    addHearts: function (n) {
      n = Math.floor(Number(n) || 0);
      if (!n) return readInt(HEARTS_KEY);
      var v = Math.max(0, readInt(HEARTS_KEY) + n);
      writeInt(HEARTS_KEY, v);
      notify();
      return v;
    },
    /* 예전 이름 호환: 보석으로 주던 보상도 이제 하트로 준다 */
    addGems: function (n) { return Wallet.addHearts(n); },
    add: function (heartsDelta, gemsDelta) {
      var d = Math.floor(Number(heartsDelta) || 0) + Math.floor(Number(gemsDelta) || 0);
      if (d) writeInt(HEARTS_KEY, Math.max(0, readInt(HEARTS_KEY) + d));
      if (d) notify();
      return { hearts: readInt(HEARTS_KEY) };
    },

    /* 잔액이 충분한지. (예전 호출 호환을 위해 두 번째 인자도 하트로 합쳐 계산) */
    canAfford: function (heartsCost, gemsCost) {
      var need = Math.floor(Number(heartsCost) || 0) + Math.floor(Number(gemsCost) || 0);
      return readInt(HEARTS_KEY) >= Math.max(0, need);
    },

    /* 잔액이 충분할 때만 차감. 성공하면 true */
    spend: function (heartsCost, gemsCost) {
      var need = Math.max(0, Math.floor(Number(heartsCost) || 0) + Math.floor(Number(gemsCost) || 0));
      var h = readInt(HEARTS_KEY);
      if (h < need) return false;
      writeInt(HEARTS_KEY, h - need);
      notify();
      return true;
    },

    /* 기존 게임에 이미 쌓여 있던 점수를 공통 지갑에 '한 번만' 더한다.
       - 다른 게임 잔액은 건드리지 않고 더하기만 한다(덮어쓰기 금지).
       - 예전 보석 점수도 하트로 합쳐 더한다.
       - 가드 키: chaea_migrated_<source> */
    migrate: function (source, localHearts, localGems) {
      var flag = 'chaea_migrated_' + source;
      try {
        if (localStorage.getItem(flag) === '1') return false;
      } catch (e) { return false; }
      var h = Math.max(0, Math.floor(Number(localHearts) || 0));
      var g = Math.max(0, Math.floor(Number(localGems) || 0));
      if (h + g) writeInt(HEARTS_KEY, readInt(HEARTS_KEY) + h + g);
      try { localStorage.setItem(flag, '1'); } catch (e) {}
      if (h + g) notify();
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
