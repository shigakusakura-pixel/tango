// mystudy.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBQjnlOfeVvWQJHDxGE9cq-jGsYF3uo0PY",
  authDomain: "mystudy-portal.firebaseapp.com",
  projectId: "mystudy-portal",
  storageBucket: "mystudy-portal.firebasestorage.app",
  messagingSenderId: "62253255474",
  appId: "1:62253255474:web:817a3cbd1ab3ea63e7e52b"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const PORTAL_URL = "https://shigakusakura-pixel.github.io/mystudyroom/";

// ① Firebaseで認証済みの本人だけを学習記録に使用する
const authenticatedUserPromise = new Promise((resolve, reject) => {
  let unsubscribe = () => {};
  unsubscribe = onAuthStateChanged(auth, (user) => {
    unsubscribe();
    if (user && user.email) {
      resolve(user);
      return;
    }
    alert("ログインが必要です。ポータルへ戻ります。");
    window.location.replace(PORTAL_URL);
    reject(new Error("Firebase Authenticationのログイン情報がありません。"));
  }, reject);
});

// ② 重複送信防止
const sentRecords = new Set();

// ③ 共通送信処理（画面ロック ＋ 送信完了アラート付き）
window.sendLearningRecord = async function(unitId, questionId, result=null) {
  const recordKey = unitId + "-" + questionId;
  if (!result && sentRecords.has(recordKey)) return;

  try {
    const user = await authenticatedUserPromise;
    // ページタイトルやパスから教科名を自動判定（例: 数学、理科など）
    const subjectName = "中学英語";

    await addDoc(collection(db, "learning_records"), {
      uid: user.uid,
      studentId: user.email.trim().toLowerCase(),
      subject: subjectName,
      unit: unitId,
      questionId: questionId,
      action: result?"単元完了":"答えを確認",
      ...(result?{correct:result.correct,total:result.total}:{}),
      timestamp: serverTimestamp()
    });

    if(!result)sentRecords.add(recordKey);
    else alert('【単元完了】'+unitId+' を1回として記録しました。');
    return true;
  } catch (e) {
    console.error("保存失敗:", e);

    alert("⚠️ 保存に失敗しました。電波の良い場所で再度お試しください。");
    return false;
  }
};
