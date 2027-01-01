// UI copy only. Films, posts, dialogue and stations travel with their data.
const messages = {
  name: {"ja": "カラバリン・ルスラン", "en": "Ruslan Karabalin"},
  language: {"ja": "日本語", "en": "EN"},
  switchLanguage: {"ja": "日本語に切り替える", "en": "Switch to English"},
  rail: {"ja": "線路", "en": "Railway"},
  street: {"ja": "リンク", "en": "Links"},
  play: {"ja": "あそぶ：タップでジャンプ", "en": "Play: tap to jump"},
  email: {"ja": "メール", "en": "email"},
  job: {"ja": "仕事", "en": "Job"},
  occupation: {"ja": "ソフトウェアエンジニア", "en": "Software engineer"},
  hobbies: {"ja": "趣味", "en": "Hobbies"},
  interests: {"ja": "映画・落語・漫才", "en": "cinema, rakugo, manzai"},
  languages: {"ja": "言語", "en": "Languages"},
  spoken: {"ja": "ロシア語・英語・日本語", "en": "Russian, English, Japanese"},
  separator: {"ja": "｜", "en": "|"},
  cinema: {"ja": "最近観た", "en": "Recently watched"},
  making: {"ja": "作っている", "en": "Making"},
  soon: {"ja": "（近日公開）", "en": "(soon)"},
  code: {"ja": "コード", "en": "Code"},
  description: {"ja": "京阪神の寄席（落語・漫才）とミニシアターの予定を地図でまとめる無料サイト。", "en": "A free map of yose (rakugo and manzai) and mini-theater schedules in Osaka, Kyoto and Kobe."},
  tanuki: {"ja": "たぬき", "en": "tanuki"},
  rabbit: {"ja": "うさぎ", "en": "rabbit"},
  frog: {"ja": "かえる", "en": "frog"},
  momo: {"ja": "桃太郎", "en": "Momotarō"},
  answer: {"ja": "正解：", "en": "Answer: "},
  passenger: {"ja": "乗客", "en": "Passenger"},
  trainAd: {"ja": "車内広告", "en": "Train ad"},
  stationPoster: {"ja": "駅のポスター", "en": "Station poster"},
  success: {"ja": "ツッコミ成功！", "en": "Nice tsukkomi!"},
  timeout: {"ja": "タイムアップ", "en": "Time up"},
  miss: {"ja": "惜しい！", "en": "Not quite"},
  end: {"ja": "終着", "en": "End of run"},
  close: {"ja": "閉じる", "en": "Close"},
  distance: {"ja": "距離", "en": "Distance"},
  stations: {"ja": "通過駅", "en": "Stations"},
  plates: {"ja": "駅名標", "en": "Plates"},
  tsukkomi: {"ja": "ツッコミ", "en": "Tsukkomi"},
  bestCombo: {"ja": "最大コンボ", "en": "Best combo"},
  topSpeed: {"ja": "最高速度", "en": "Top speed"},
  score: {"ja": "スコア", "en": "Score"},
  best: {"ja": "ベスト", "en": "Best"},
  retry: {"ja": "▸ タップでもう一回", "en": "▸ Tap to retry"},
  map: {"ja": "路線マップ", "en": "Route map"},
  hint: {"ja": "タップで屋根をジャンプ", "en": "tap to hop train roofs"},
  hudBest: {"ja": "ベスト", "en": "best"},
  combo: {"ja": "コンボ", "en": " combo"},
  paused: {"ja": "一時停止・タップで再開", "en": "paused · tap to resume"},
  start: {"ja": "あそぶ：タップで列車の屋根をジャンプ", "en": "Play: tap to hop between train roofs"},
  retryLabel: {"ja": "。タップでもう一回", "en": ". Tap to retry"},
  resumeLabel: {"ja": "。一時停止・タップで再開", "en": ". Paused. Tap to resume"},
  lap: {"ja": "{n}本目", "en": "Lap {n}"},
  unique: {"ja": "通過駅数（重複なし）", "en": "Unique stations"},
  passed: {"ja": "延べ通過駅数", "en": "Stations passed"},
  previous: {"ja": "前の駅", "en": "Previous station"},
  next: {"ja": "次の駅", "en": "Next station"},
  station: {"ja": "駅", "en": "Station"},
};

const i18n = {
  get lang() { return document.documentElement.lang; },
  get other() { return i18n.lang === 'ja' ? 'en' : 'ja'; },
  tr(key, lang = i18n.lang) { return messages[key][lang]; }
};

if (typeof document === 'undefined') {
  module.exports = messages;
} else {
  const {tr} = i18n;
  // Keep Japanese readable without JS. Build both variants before motion.js
  // splits the sign into letters, then let the existing CSS switch them.
  for (const original of document.querySelectorAll('span.ja')) {
    const copy = original.cloneNode(true);
    copy.classList.replace('ja', 'en');
    if (copy.lang) copy.lang = 'en';
    original.after(copy);
    for (const [node, lang] of [[original, 'ja'], [copy, 'en']]) {
      const fields = node.hasAttribute('data-copy') ? [node] : node.querySelectorAll('[data-copy]');
      for (const field of fields) field.textContent = tr(field.dataset.copy, lang);
    }
  }
  document.querySelector('.en .soon').before(' ');
  for (const lang of ['ja', 'en']) {
    document.querySelector('.postbox .' + lang).setAttribute('aria-label', tr('email', lang));
  }

  const toggle = document.getElementById('language');
  function renderLanguage() {
    toggle.lang = i18n.other;
    toggle.textContent = tr('language', toggle.lang);
    toggle.setAttribute('aria-label', tr('switchLanguage', toggle.lang));
    document.title = tr('name') + ' — ~/osaka';
    for (const key of ['rail', 'street']) {
      document.querySelector('.' + key).setAttribute('aria-label', tr(key));
    }
    if (!window.OsakaGame) document.getElementById('strip').setAttribute('aria-label', tr('play'));
  }
  toggle.onclick = () => {
    document.documentElement.lang = i18n.other;
    renderLanguage();
  };
  renderLanguage();
  toggle.hidden = false;
}
