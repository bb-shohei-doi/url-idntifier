// 既存のスタイル要素を削除する関数
function removeExistingStyles() {
  const existingStyles = document.querySelectorAll('[data-localhost-identifier]');
  existingStyles.forEach(el => el.remove());
}

// フローティングオブジェクトを作成してアニメーション表示する
function createFloatingObjects(settings) {
  // 既存の要素を削除
  removeExistingStyles();
  
  // コンテナ作成
  const container = document.createElement('div');
  container.setAttribute('data-localhost-identifier', 'container');
  container.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 9999;
    overflow: hidden;
  `;
  
  // 設定に基づいてオブジェクトを作成
  const count = settings.objectCount || 3;
  const objectType = settings.objectType || 'text';
  const animationSpeed = settings.animationSpeed || 'normal';
  const displayText = settings.text || 'LOCAL';
  const textColor = settings.color || 'rgba(255, 0, 0, 0.5)';
  
  // アニメーション速度に応じた時間設定
  let durationMin, durationMax;
  switch(animationSpeed) {
    case 'slow':
      durationMin = 15;
      durationMax = 25;
      break;
    case 'fast':
      durationMin = 5;
      durationMax = 10;
      break;
    default: // normal
      durationMin = 8;
      durationMax = 15;
  }
  
  // オブジェクトを生成
  for (let i = 0; i < count; i++) {
    createSingleObject(container, objectType, durationMin, durationMax, displayText, textColor);
  }
  
  document.body.appendChild(container);
}

// 単一のフローティングオブジェクトを生成
function createSingleObject(container, type, durationMin, durationMax, displayText, textColor) {
  const obj = document.createElement('div');
  obj.setAttribute('data-localhost-identifier', 'object');
  
  // オブジェクトの内容を設定
  switch(type) {
    case 'text':
      obj.textContent = displayText;
      obj.style.cssText += `
        font-family: sans-serif;
        font-weight: bold;
        color: ${textColor};
        font-size: ${Math.floor(Math.random() * 10) + 14}px;
      `;
      break;
    default:
      obj.textContent = getRandomEmoji();
      obj.style.fontSize = '24px';
  }
  
  // ランダムな開始位置
  const startFromRight = Math.random() > 0.5;
  const yPos = Math.random() * 90; // 0-90% の範囲でY座標を設定
  
  // アニメーション時間をランダムに設定
  const duration = Math.floor(Math.random() * (durationMax - durationMin)) + durationMin;
  
  // スタイル設定
  obj.style.cssText += `
    position: absolute;
    ${startFromRight ? 'right: -50px' : 'left: -50px'};
    top: ${yPos}%;
    opacity: 0.7;
    transform: translateY(-50%);
    animation: float${startFromRight ? 'Left' : 'Right'} ${duration}s linear infinite;
    pointer-events: none;
  `;
  
  // アニメーションキーフレームを作成
  const styleSheet = document.createElement('style');
  styleSheet.setAttribute('data-localhost-identifier', 'style');
  styleSheet.textContent = `
    @keyframes floatRight {
      from { left: -50px; }
      to { left: calc(100% + 50px); }
    }
    @keyframes floatLeft {
      from { right: -50px; }
      to { right: calc(100% + 50px); }
    }
  `;
  
  document.head.appendChild(styleSheet);
  container.appendChild(obj);
}

// ランダムな絵文字を返す関数
function getRandomEmoji() {
  const emojis = ['🔧', '⚙️', '🛠️', '💻', '🖥️', '🌐', '🔄', '🚧', '⚠️', '🐞', '👨‍💻', '👩‍💻', '🔍', '🧪', '📊'];
  return emojis[Math.floor(Math.random() * emojis.length)];
}

// URLパターンがマッチするかチェック（ワイルドカード対応）
function isMatch(url, pattern) {
  
  // URLパターンが空の場合
  if (!pattern || pattern.trim() === '') {
    return false;
  }
  
  // 単純な部分一致チェック（ワイルドカードなしの場合）
  if (!pattern.includes('*')) {
    return url.includes(pattern);
  }
  
  try {
    // ワイルドカードを正規表現に変換
    const regexPattern = pattern
      .replace(/\./g, '\\.')   // ドットをエスケープ
      .replace(/\//g, '\\/');  // スラッシュをエスケープ

    const regexStr = "^" + regexPattern.replace(/\*/g, ".*") + "$";
    const regex = new RegExp(regexStr);
    const result = regex.test(url);
    
    return result;
  } catch (e) {
    console.error("無効な正規表現パターン:", pattern, e);
    // 単純な部分一致でフォールバック
    return url.includes(pattern.replace(/\*/g, ''));
  }
}

// 設定に基づいてフローティングオブジェクトを適用
chrome.storage.sync.get([
  'enabled', 'objectType', 'objectCount', 
  'urlPatterns', 'urlConfigs'
], (data) => {
  // デフォルトで有効
  const enabled = data.enabled !== undefined ? data.enabled : true;
  
  if (!enabled) {
    return;
  }
  
  const currentURL = window.location.href;
  
  // まず、URL固有設定をチェック
  let urlConfig = null;
  if (data.urlConfigs && Array.isArray(data.urlConfigs) && data.urlConfigs.length > 0) {
    urlConfig = data.urlConfigs.find(config => {
      if (!config || !config.url) return false;
      return isMatch(currentURL, config.url);
    });
  }
  
  // URL固有設定にマッチした場合は、そのURLの特定の設定を適用
  if (urlConfig && urlConfig.settings) {
    createFloatingObjects({
      objectType: 'text',
      objectCount: data.objectCount || 3,
      animationSpeed: urlConfig.settings.speed || 'normal',
      text: urlConfig.settings.text || 'Development',
      color: urlConfig.settings.color || '#ff0000'
    });
    return;
  }
  
  // URL固有設定にマッチしなかった場合は、一般的なURLパターンをチェック
  let shouldApply = false;
  
  if (!data.urlPatterns || data.urlPatterns.length === 0) {
    // デフォルトのlocalhostとIPのパターン
    const defaultPatterns = ["http://localhost:", "http://127.0.0.1:"];
    shouldApply = defaultPatterns.some(pattern => currentURL.includes(pattern));
  } else {
    shouldApply = data.urlPatterns.some(pattern => isMatch(currentURL, pattern));
  }
});