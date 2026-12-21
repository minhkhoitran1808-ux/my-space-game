// Vân Kiếm Lục — tài khoản & lưu online qua Firebase (bản APK / web độc lập).
// Lần đầu mở game: tự tạo tài khoản khách ẩn danh để lưu online ngay. Người chơi có thể gắn email
// (giữ nguyên tiến trình) để đăng nhập lại trên máy khác. Bản artifact trên claude.ai không dùng tệp này.
import { S, emit, saveLocal } from './state.js';
import { FB_CONFIG } from './fbconfig.js';

let F = null, auth = null, fs = null, net = null;
export const acct = { on: false, state: 'off', kind: 'guest', email: '', uid: '' };

const MSG = {
  'auth/invalid-email': 'Email không hợp lệ',
  'auth/missing-password': 'Hãy nhập mật khẩu',
  'auth/weak-password': 'Mật khẩu cần ít nhất 6 ký tự',
  'auth/email-already-in-use': 'Email này đã có tài khoản: hãy chọn Đăng nhập',
  'auth/invalid-credential': 'Sai email hoặc mật khẩu',
  'auth/wrong-password': 'Sai email hoặc mật khẩu',
  'auth/user-not-found': 'Không có tài khoản với email này',
  'auth/too-many-requests': 'Thử quá nhiều lần, hãy đợi một lát',
  'auth/network-request-failed': 'Không có mạng',
  'auth/credential-already-in-use': 'Tài khoản Google này đã gắn với tiến trình khác',
};
export const errText = e => MSG[e?.code] || 'Có lỗi xảy ra, thử lại sau';

// lớp nối: cùng kiểu gọi với kho dữ liệu của artifact (db.doc().get/set, collection().orderBy().limit().get)
function adapter() {
  const query = (c, cs) => ({
    orderBy: (f, d) => query(c, [...cs, F.orderBy(f, d)]),
    limit: n => query(c, [...cs, F.limit(n)]),
    get: async () => { const q = await F.getDocs(F.query(F.collection(fs, c), ...cs)); return { docs: q.docs.map(d => ({ id: d.id, data: () => d.data() })) }; },
  });
  return {
    doc: p => ({
      get: async () => { const s = await F.getDoc(F.doc(fs, p)); return { exists: s.exists(), data: () => s.data() }; },
      set: d => F.setDoc(F.doc(fs, p), d),
    }),
    collection: c => query(c, []),
  };
}

function setUser(u) {
  acct.uid = u?.uid || '';
  acct.email = u?.email || '';
  acct.kind = !u ? 'guest' : u.isAnonymous ? 'guest' : (u.providerData.some(p => p.providerId === 'google.com') ? 'google' : 'email');
  acct.state = u ? 'online' : 'connecting';
  emit('acct');
}

export async function startFirebase(n) {
  const cfg = window.__VK_FB || FB_CONFIG;
  if (!cfg) return false;
  net = n;
  try {
    F = await import('../lib/firebase.js');
    const app = F.initializeApp(cfg);
    auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
    fs = F.initializeFirestore(app, {});
    if (cfg.emu) { F.connectAuthEmulator(auth, `http://${cfg.emu}:9099`, { disableWarnings: true }); F.connectFirestoreEmulator(fs, cfg.emu, 8080); }
  } catch (e) { console.error(e); acct.state = 'error'; emit('acct'); return false; }
  acct.on = true; acct.state = 'connecting'; emit('acct');
  net.db = adapter();
  F.onAuthStateChanged(auth, async u => {
    if (acct.leaving) return;
    if (!u) {
      try { await F.signInAnonymously(auth); } catch (e) { acct.state = 'error'; emit('acct'); }
      return;
    }
    setUser(u);
    if (net.uid !== u.uid) { net.uid = u.uid; net.cloudReady = false; await net.cloudLoad(); }
  });
  return true;
}

// khách -> email: gắn vào chính tài khoản đang chơi, giữ nguyên tiến trình
export async function register(email, pw) {
  const cred = F.EmailAuthProvider.credential(email.trim(), pw);
  const r = await F.linkWithCredential(auth.currentUser, cred);
  setUser(r.user);
  await net.cloudSave(true);
}
export async function login(email, pw) {
  // khách sắp rời đi: gỡ dòng xếp hạng của khách để bảng không bị trùng tên; đăng nhập hỏng thì ghi lại
  const guest = auth.currentUser?.isAnonymous ? auth.currentUser.uid : null;
  if (guest) try { await F.deleteDoc(F.doc(fs, `rank/${guest}`)); } catch (e) { }
  try { await F.signInWithEmailAndPassword(auth, email.trim(), pw); }
  catch (e) { if (guest) { net.lastRank = null; net.pushRank(); } throw e; }
}
export async function resetPw(email) { await F.sendPasswordResetEmail(auth, email.trim()); }
// đăng xuất: tiến trình đã nằm an toàn trên tài khoản; máy này quay về khách mới
export async function logout() {
  await net.cloudSave(true);
  net.uid = null; net.cloudReady = false; acct.leaving = true;
  await F.signOut(auth);
}

// Google: chỉ có trên APK khi đã cài plugin đăng nhập gốc (cần google-services.json của dự án)
export const googleReady = () => !!window.Capacitor?.Plugins?.FirebaseAuthentication;
export async function google() {
  const P = window.Capacitor.Plugins.FirebaseAuthentication;
  const r = await P.signInWithGoogle({ skipNativeAuth: true });
  const cred = F.GoogleAuthProvider.credential(r.credential?.idToken);
  if (auth.currentUser?.isAnonymous) {
    try { const x = await F.linkWithCredential(auth.currentUser, cred); setUser(x.user); await net.cloudSave(true); return; }
    catch (e) { if (e?.code !== 'auth/credential-already-in-use') throw e; }
  }
  await F.signInWithCredential(auth, cred);
}
export function saveNow() { saveLocal(); return net?.cloudSave(true); }
