// Vân Kiếm Lục — mạng: PvP 1v1 trực tiếp (room), lưu đám mây & bảng xếp hạng (db)
// Mọi dữ liệu nhận được từ người khác đều là dữ liệu không tin cậy: được kiểm tra và giới hạn trước khi dùng.
import { isFit } from './fits.js';
import { S, emit, calcStats, power, saveLocal, setState, teamList } from './state.js';
import { docSao, eqOf } from './bacpet.js';
import { BEAST_BY } from './data.js';
import { lookKey, okLook } from './weapon.js';

const num = (v, a, b, d = 0) => { v = +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
const str = (v, n = 16) => String(v ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n);
const code = () => Math.random().toString(36).slice(2, 10);

export class Net {
  constructor(game) {
    this.game = game;
    this.room = null; this.db = null; this.user = null; this.uid = null;
    this.duelRoom = null; this.pending = null; this.peers = []; this.me = null;
    this.status = 'offline';
    this.offs = [];
  }

  async init() {
    if (!window.claude?.use) {
      this.status = 'offline'; emit('net');
      // APK / web độc lập: tài khoản & lưu online qua Firebase nếu đã có cấu hình
      try { const A = await import('./account.js'); this.acct = A; await A.startFirebase(this); } catch (e) { console.error(e); }
      return;
    }
    this.status = 'connecting'; emit('net');
    try {
      const [room, user, db] = await Promise.all([
        window.claude.use('room').catch(() => null),
        window.claude.use('user').catch(() => null),
        window.claude.use('db').catch(() => null),
      ]);
      this.room = room; this.user = user; this.db = db;
      if (user) this.uid = await user.id().catch(() => null);
      if (db && this.uid) this.cloudLoad();
      if (room) this.setupLobby(); else { this.status = 'offline'; emit('net'); }
    } catch (e) { this.status = 'offline'; emit('net'); }
  }

  // ---------- sảnh chờ ----------
  profile() {
    const st = calcStats();
    return {
      v: 1, n: str(S.name || 'Đạo hữu'), lv: S.lv, cp: power(st), r: Math.round(S.pvp.rating),
    };
  }
  fighter() {
    const st = calcStats();
    const s = {};
    for (const k of ['atk', 'hp', 'def', 'crit', 'cdmg', 'aspd', 'ls', 'skill', 'cdr', 'team']) s[k] = Math.round(st[k] * 10) / 10;
    return { ...this.profile(), st: s, fx: st.fx, glow: this.game.weaponGlow(), w: S.eq.wpn ? lookKey(S.eq.wpn) : '', look: S.look || null, b: teamList().map(([id, b]) => [id, Math.min(6, Math.floor(eqOf(b.t))), 0, 1, b.t]) };
  }
  setupLobby() {
    const R = this.room;
    this.offs.push(R.onConnection(c => { this.status = c ? 'online' : 'connecting'; emit('net'); }, e => { this.status = 'offline'; emit('net'); }));
    this.offs.push(R.onPeers(ch => {
      this.peers = ch.peers;
      const me = ch.peers.find(p => p.isMe && p.sameTab); if (me) this.me = me.peer;
      if (this.pending && ch.left.some(p => p.peer === this.pending.peer)) { this.pending = null; emit('toast', 'Đối thủ đã rời đi'); }
      emit('peers');
    }));
    this.offs.push(R.on('duel', m => {
      if (m.isMe || !m.data || m.data.to !== this.me) return;
      if (this.duelRoom || this.game.duel) { R.emit('duelno', { to: m.peer, code: str(m.data.code, 12), why: 'busy' }).catch(() => {}); return; }
      emit('challenge', { peer: m.peer, code: str(m.data.code, 12), p: this.cleanProfile(m.data.p) });
    }));
    this.offs.push(R.on('duelok', m => {
      if (m.isMe || !m.data || m.data.to !== this.me || !this.pending || m.data.code !== this.pending.code) return;
      const c = this.pending.code; this.pending = null;
      this.enterDuel(c, m.peer);
    }));
    this.offs.push(R.on('duelno', m => {
      if (m.isMe || !m.data || m.data.to !== this.me || !this.pending || m.data.code !== this.pending.code) return;
      this.pending = null; emit('toast', m.data.why === 'busy' ? 'Đối thủ đang bận luận kiếm' : 'Đối thủ đã từ chối'); emit('peers');
    }));
    this.lobbyPresence('idle');
    this.presT = setInterval(() => this.lobbyPresence(), 15000);
  }
  lobbyPresence(st) {
    if (st) this.lobbyState = st;
    this.room?.presence({ vk: { ...this.profile(), s: this.lobbyState || 'idle' } }).catch(() => {});
  }
  cleanProfile(p) {
    p = p || {};
    return { n: str(p.n) || 'Đạo hữu', lv: num(p.lv, 1, 100, 1), cp: num(p.cp, 0, 1e9), r: num(p.r, 0, 5000, 1000), s: str(p.s, 8) };
  }
  lobby() {
    return this.peers.filter(p => !p.isMe && p.presence?.vk).map(p => ({ peer: p.peer, ...this.cleanProfile({ ...p.presence.vk }) }));
  }
  challenge(peer) {
    if (!this.room || this.pending || this.duelRoom) return;
    const c = code();
    this.pending = { peer, code: c, t: Date.now() };
    this.room.emit('duel', { to: peer, code: c, p: this.profile() }).catch(() => { this.pending = null; emit('toast', 'Không gửi được lời thách đấu'); });
    setTimeout(() => { if (this.pending && this.pending.code === c) { this.pending = null; emit('toast', 'Không có hồi âm'); emit('peers'); } }, 20000);
    emit('peers');
  }
  accept(ch) {
    if (!this.room) return;
    this.room.emit('duelok', { to: ch.peer, code: ch.code }).then(() => this.enterDuel(ch.code, ch.peer)).catch(() => emit('toast', 'Kết nối gián đoạn'));
  }
  decline(ch) { this.room?.emit('duelno', { to: ch.peer, code: ch.code }).catch(() => {}); }

  // ---------- trận đấu trực tiếp ----------
  async enterDuel(c, peer) {
    try {
      this.lobbyPresence('duel');
      const D = await this.room.join('duel-' + c);
      this.duelRoom = D; this.duelPeer = peer; this.duelOffs = [];
      emit('toast', 'Đang vào Luận Kiếm Đài…');
      await D.presence({ f: this.fighter(), g: null });
      let started = false;
      const start = opp => {
        if (started) return; started = true;
        this.game.net = this;
        this.game.startDuel({ online: true, opp, rating: opp.r });
      };
      this.duelOffs.push(D.onPeers(ch => {
        for (const p of ch.peers) {
          if (p.isMe || p.peer !== peer) continue;
          const pr = p.presence || {};
          if (!started && pr.f) start(this.cleanFighter(pr.f));
          if (started && pr.g) this.game.netRecv(pr.g);
        }
        if (started && ch.left.some(p => p.peer === peer) && this.game.duel && !this.game.duel.over) { emit('toast', 'Đối thủ đã rời trận'); this.game.endDuel('win'); }
      }));
      this.duelOffs.push(D.on('hit', m => { if (!m.isMe && m.peer === peer && m.data) this.game.netHit(m.data); }));
      this.duelOffs.push(D.on('fx', m => { if (!m.isMe && m.peer === peer && m.data) this.game.netFxRecv(m.data); }));
      setTimeout(() => { if (!started && this.duelRoom === D) { emit('toast', 'Đối thủ không vào trận'); this.leaveDuel(); } }, 15000);
    } catch (e) {
      emit('toast', 'Không mở được phòng luận kiếm');
      this.leaveDuel();
    }
  }
  cleanFighter(f) {
    const p = this.cleanProfile(f), s = f.st || {}, lv = p.lv;
    // chặn chỉ số phi lý so với cấp độ
    const cap = 40 * (1 + lv * lv * 0.5);
    const st = {
      atk: num(s.atk, 1, cap), hp: num(s.hp, 50, cap * 30), def: num(s.def, 0, cap), crit: num(s.crit, 0, 80), cdmg: num(s.cdmg, 100, 600, 150),
      aspd: num(s.aspd, 0, 60), ls: num(s.ls, 0, 30), skill: num(s.skill, 0, 200), cdr: num(s.cdr, 0, 40), team: num(s.team, 0, 10), fx: {},
    };
    const fx = f.fx || {};
    if (fx.thunder) st.fx.thunder = num(fx.thunder, 0, 30); if (fx.wave) st.fx.wave = 1;
    const beasts = Array.isArray(f.b) ? f.b.slice(0, 3).filter(x => Array.isArray(x) && BEAST_BY[x[0]]).map(x => [String(x[0]), { t: docSao(x.length > 4 ? { t: x[4] } : x.length > 2 ? { k: x[2], s: x[3] } : num(x[1], 1, 6, 1)) }]) : [];
    const look = {};
    if (f.look && typeof f.look === 'object') {
      for (const k of ['robe', 'robe2', 'hair', 'eye', 'skin', 'mark']) if (Number.isInteger(f.look[k])) look[k] = num(f.look[k], 0, 0xffffff);
      for (const [k, m] of [['sex', 1], ['hs', 4], ['wide', 1], ['stern', 2]]) if (Number.isInteger(f.look[k])) look[k] = num(f.look[k], 0, m);
      if (isFit(f.look.fit)) look.fit = f.look.fit;
    }
    if (look.robe === undefined && !look.fit) Object.assign(look, { robe: 0x3a4a78, robe2: 0xa8c4f0 }); // cùng vẻ mặc định thì đổi áo lam cho dễ phân biệt
    return { ...p, name: p.n, st, beasts, look, w: okLook(f.w) ? String(f.w) : '', glow: Number.isInteger(f.glow) ? num(f.glow, 0, 0xffffff) : 0x9fdcff };
  }
  sendState(g) { this.duelRoom?.presence({ g }).catch(() => {}); }
  sendHit(h) { this.duelRoom?.emit('hit', h).catch(() => {}); }
  sendFx(f) { this.duelRoom?.emit('fx', f).catch(() => {}); }
  async leaveDuel() {
    for (const f of this.duelOffs || []) try { f(); } catch (e) { }
    this.duelOffs = [];
    const D = this.duelRoom; this.duelRoom = null; this.duelPeer = null;
    if (D) try { await D.leave(); } catch (e) { }
    this.lobbyPresence('idle');
  }

  // ---------- lưu đám mây & bảng xếp hạng ----------
  async cloudLoad(tries = 0) {
    const uid = this.uid;
    try {
      const snap = await this.db.doc(`data/users/${uid}/save`).get();
      if (uid !== this.uid) return;
      const remote = snap.exists && typeof snap.data().json === 'string' ? JSON.parse(snap.data().json) : null;
      const fresh = !S.name || (S.lv <= 1 && !S.acctUid);
      if (!remote) S.acctUid = uid;
      else if (S.acctUid && S.acctUid !== uid && !fresh) {
        // máy này đang giữ tiến trình của tài khoản khác: để người chơi chọn
        this.conflict = { uid, remote };
        emit('acctConflict', { lv: remote.lv || 1, name: remote.name || '', mine: { lv: S.lv, name: S.name } });
        return;
      } else if (fresh || (remote.savedAt || 0) > (S.savedAt || 0) + 5000) {
        setState({ ...remote, acctUid: uid }); saveLocal();
        emit('toast', 'Đã tải tiến trình từ đám mây');
        emit('cloudLoaded');
      } else S.acctUid = uid;
      this.cloudReady = true;
      if (!remote) this.cloudSave(true);
    } catch (e) {
      this.cloudReady = false; console.warn('cloudLoad', tries, e?.code || e?.message || e);
      // vừa đổi tài khoản: phiên đăng nhập của kho dữ liệu có thể chưa kịp cập nhật, thử lại
      if (uid === this.uid && tries < 5) setTimeout(() => { if (uid === this.uid) this.cloudLoad(tries + 1); }, 700 * (tries + 1));
    }
  }
  resolveConflict(useRemote) {
    const c = this.conflict; if (!c || c.uid !== this.uid) return;
    this.conflict = null;
    if (useRemote) { setState({ ...c.remote, acctUid: c.uid }); saveLocal(); emit('cloudLoaded'); emit('toast', 'Đã tải tiến trình của tài khoản'); }
    else { S.acctUid = c.uid; saveLocal(); }
    this.cloudReady = true;
    if (!useRemote) this.cloudSave(true);
  }
  async cloudSave(force) {
    if (!this.db || !this.uid || !this.cloudReady || this.saving) return;
    const now = Date.now();
    if (!force && now - (this.lastCloud || 0) < 60000) return;
    this.saving = true; this.lastCloud = now;
    try { await this.db.doc(`data/users/${this.uid}/save`).set({ json: JSON.stringify(S), t: now }); } catch (e) { }
    this.saving = false;
    this.pushRank();
  }
  async pushRank() {
    if (!this.db || !this.uid || !S.name) return;
    const p = this.profile();
    const body = { n: p.n, lv: p.lv, cp: p.cp, r: p.r, w: S.pvp.w, l: S.pvp.l, t: Date.now() };
    const k = JSON.stringify([body.n, body.lv, body.cp, body.r, body.w, body.l]);
    if (k === this.lastRank) return;
    this.lastRank = k;
    try { await this.db.doc(`rank/${this.uid}`).set(body); } catch (e) { }
  }
  async ranking() {
    if (!this.db) return null;
    try {
      const q = await this.db.collection('rank').orderBy('r', 'desc').limit(30).get();
      return q.docs.map(d => { const x = d.data() || {}; return { me: d.id === this.uid, n: str(x.n) || 'Đạo hữu', lv: num(x.lv, 1, 100, 1), cp: num(x.cp, 0, 1e9), r: num(x.r, 0, 5000, 1000), w: num(x.w, 0, 1e6), l: num(x.l, 0, 1e6) }; });
    } catch (e) { return null; }
  }
}
