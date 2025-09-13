document.addEventListener('DOMContentLoaded', () => {
  // UI要素の取得
  const enabled = document.getElementById('enabled');
  const objectCount = document.getElementById('objectCount');
  const objectCountValue = document.getElementById('objectCountValue');
  const urlPatterns = document.getElementById('urlPatterns');
  const saveButton = document.getElementById('saveButton');
  const message = document.getElementById('message');
  
  // URL固有設定関連の要素
  const addUrlConfigBtn = document.getElementById('addUrlConfig');
  const urlConfigsContainer = document.getElementById('urlConfigsContainer');
  const urlConfigTemplate = document.getElementById('url-config-template');
  
  // URL固有設定のリスト
  let urlConfigs = [];

  // デバッグ用のメッセージ表示関数
  function showDebugMessage(type, data) {
    console.log(`[Debug][${type}]`, data);
  }

  // 保存済み設定の読み込み
  chrome.storage.sync.get([
    'enabled', 'objectCount',
    'urlPatterns', 'urlConfigs'
  ], (data) => {
    showDebugMessage('設定読み込み', data);
    
    if (data.enabled !== undefined) {
      enabled.checked = data.enabled;
    }
    if (data.objectCount !== undefined) {
      objectCount.value = data.objectCount;
      objectCountValue.textContent = data.objectCount;
    }
    
    // URLパターンの読み込み
    if (data.urlPatterns && Array.isArray(data.urlPatterns)) {
      urlPatterns.value = data.urlPatterns.join('\n');
      showDebugMessage('URLパターン読み込み', data.urlPatterns);
    } else {
      // デフォルト値
      urlPatterns.value = "http://localhost:*/*\nhttp://127.0.0.1:*/*";
    }
    
    // URL固有の設定を読み込み
    if (data.urlConfigs && Array.isArray(data.urlConfigs) && data.urlConfigs.length > 0) {
      showDebugMessage('URL固有設定を読み込み', data.urlConfigs);
      urlConfigs = JSON.parse(JSON.stringify(data.urlConfigs)); // ディープコピーを作成
      renderUrlConfigs();
    } else {
      // サンプル設定をデフォルトとして追加
      urlConfigs = [
        {
          url: 'http://localhost.*',
          settings: {
            text: 'LOCAL開発',
            color: '#ff0000',
            speed: 'normal'
          }
        },
        {
          url: 'https://example.com',
          settings: {
            text: 'サンプルサイト',
            color: '#00ff00',
            speed: 'slow'
          }
        }
      ];
      showDebugMessage('デフォルトURL設定を適用', urlConfigs);
      renderUrlConfigs();
    }
  });

  // URL設定の追加ボタン
  addUrlConfigBtn.addEventListener('click', () => {
    // 新しい設定を追加
    urlConfigs.push({
      url: "",
      settings: {
        text: "Development",
        color: "#ff0000",
        speed: "normal"
      }
    });
    renderUrlConfigs();
  });
  
  // URL固有設定を画面に表示
  function renderUrlConfigs() {
    // 既存の設定をクリア
    urlConfigsContainer.innerHTML = '';
    
    showDebugMessage('URL設定の描画', urlConfigs);
    
    // 各設定を表示
    urlConfigs.forEach((config, index) => {
      const configElement = urlConfigTemplate.cloneNode(true);
      configElement.id = `url-config-${index}`;
      configElement.style.display = 'block';
      
      // パターン表示
      const patternDisplay = configElement.querySelector('.url-config-pattern');
      patternDisplay.textContent = config.url || 'New setting';
      
      // 入力フィールド設定
      const patternInput = configElement.querySelector('.url-pattern');
      const labelTextInput = configElement.querySelector('.url-label-text');
      const labelColorInput = configElement.querySelector('.url-label-color');
      const colorPreview = configElement.querySelector('.color-preview');
      
      patternInput.value = config.url || '';
      labelTextInput.value = config.settings?.text || '';
      
      // 色設定
      const colorHex = (config.settings?.color?.startsWith('rgba')) 
        ? rgbaToHex(config.settings.color)
        : (config.settings?.color || '#ff0000');
      labelColorInput.value = colorHex;
      colorPreview.style.backgroundColor = colorHex;
      
      // アニメーション速度選択要素を追加
      if (!configElement.querySelector('.url-animation-speed')) {
        const speedContainer = document.createElement('div');
        speedContainer.style.marginBottom = '8px';
        speedContainer.innerHTML = `
          <label>Animation speed:</label>
          <select class="url-animation-speed">
            <option value="slow">slow</option>
            <option value="normal" selected>normal</option>
            <option value="fast">fast</option>
          </select>
        `;
        configElement.querySelector('.url-config-body').appendChild(speedContainer);
      }
      
      const speedSelect = configElement.querySelector('.url-animation-speed');
      speedSelect.value = config.settings?.speed || 'normal';
      
      // 色変更イベント
      labelColorInput.addEventListener('input', () => {
        colorPreview.style.backgroundColor = labelColorInput.value;
        // 設定オブジェクト更新
        if (!urlConfigs[index].settings) {
          urlConfigs[index].settings = {};
        }
        urlConfigs[index].settings.color = labelColorInput.value;
      });
      
      // 入力変更イベント
      patternInput.addEventListener('change', () => {
        urlConfigs[index].url = patternInput.value;
        patternDisplay.textContent = patternInput.value || 'New setting';
      });
      
      labelTextInput.addEventListener('change', () => {
        if (!urlConfigs[index].settings) {
          urlConfigs[index].settings = {};
        }
        urlConfigs[index].settings.text = labelTextInput.value;
      });
      
      speedSelect.addEventListener('change', () => {
        if (!urlConfigs[index].settings) {
          urlConfigs[index].settings = {};
        }
        urlConfigs[index].settings.speed = speedSelect.value;
      });
      
      // 削除ボタン
      const removeBtn = configElement.querySelector('.btn-remove');
      removeBtn.addEventListener('click', () => {
        urlConfigs.splice(index, 1);
        renderUrlConfigs();
      });
      
      urlConfigsContainer.appendChild(configElement);
    });
  }

  // オブジェクト数のスライダー変更時の表示更新
  objectCount.addEventListener('input', () => {
    objectCountValue.textContent = objectCount.value;
  });

  // 保存ボタンのクリックイベント
  saveButton.addEventListener('click', () => {
    // URLパターンを配列に変換
    let patternArray = urlPatterns.value
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);
    
    // URL固有設定を処理
    const processedUrlConfigs = urlConfigs
      .filter(config => config.url)
      .map(config => {
        // 設定が存在しない場合はデフォルト値を設定
        if (!config.settings) {
          config.settings = {};
        }
        
        return {
          url: config.url,
          settings: {
            text: config.settings.text || 'Development',
            color: config.settings.color || '#ff0000',
            speed: config.settings.speed || 'normal'
          }
        };
      });
    
    // 設定を保存
    const settings = {
      enabled: enabled.checked,
      objectCount: parseInt(objectCount.value),
      urlPatterns: patternArray,
      urlConfigs: processedUrlConfigs
    };
    
    showDebugMessage('save setting', settings);
    
    chrome.storage.sync.set(settings, () => {
      // 保存成功メッセージを表示
      message.style.display = 'block';
      message.textContent = 'save success';
      setTimeout(() => {
        message.style.display = 'none';
      }, 2000);
      
      // デバッグ用に保存した設定を再度取得して確認
      chrome.storage.sync.get(['urlConfigs'], data => {
        showDebugMessage('confirm setting', data.urlConfigs);
      });
      
      // URL固有設定に該当するタブと一般的なURLパターンに該当するタブの両方をリロード
      chrome.tabs.query({}, (tabs) => {
        tabs.forEach(tab => {
          const shouldReload = shouldApplyToTab(tab.url, patternArray) || 
                              shouldApplyUrlConfig(tab.url, processedUrlConfigs);
          if (shouldReload) {
            chrome.tabs.reload(tab.id);
          }
        });
      });
    });
  });

  // RGBA文字列をHEX色コードに変換する関数
  function rgbaToHex(rgba) {
    // RGBA値を解析
    const rgbaValues = rgba.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!rgbaValues) return '#ff0000';
    
    // RGB値を16進数に変換
    const r = parseInt(rgbaValues[1]).toString(16).padStart(2, '0');
    const g = parseInt(rgbaValues[2]).toString(16).padStart(2, '0');
    const b = parseInt(rgbaValues[3]).toString(16).padStart(2, '0');
    
    return `#${r}${g}${b}`;
  }

  // URLパターンがタブに適用すべきかチェック
  function shouldApplyToTab(tabUrl, patterns) {
    console.log("Checking if URL matches general patterns:", tabUrl);
    
    if (!patterns || patterns.length === 0) {
      // デフォルトのパターン
      const defaultPatterns = ["http://localhost:", "http://127.0.0.1:"];
      const result = defaultPatterns.some(pattern => tabUrl.includes(pattern));
      console.log("Using default patterns, result:", result);
      return result;
    }
    
    return patterns.some(pattern => {
      // ワイルドカードをエスケープ
      const regexPattern = pattern
        .replace(/\./g, '\\.')   // ドットをエスケープ
        .replace(/\//g, '\\/');  // スラッシュをエスケープ

      // ワイルドカードを正規表現に変換
      const regexStr = "^" + regexPattern.replace(/\*/g, ".*") + "$";
      try {
        const regex = new RegExp(regexStr);
        const result = regex.test(tabUrl);
        console.log("Pattern:", pattern, "Regex:", regexStr, "Match:", result);
        return result;
      } catch (e) {
        console.error("Invalid regex pattern:", regexStr, e);
        return false;
      }
    });
  }

  // URL固有設定がタブに適用すべきかチェック
  function shouldApplyUrlConfig(tabUrl, urlConfigs) {
    if (!urlConfigs || urlConfigs.length === 0) return false;
    
    return urlConfigs.some(config => {
      // ワイルドカードをエスケープ
      const regexPattern = config.url
        .replace(/\./g, '\\.')   // ドットをエスケープ
        .replace(/\//g, '\\/');  // スラッシュをエスケープ

      // ワイルドカードを正規表現に変換
      const regexStr = "^" + regexPattern.replace(/\*/g, ".*") + "$";
      try {
        const regex = new RegExp(regexStr);
        const result = regex.test(tabUrl);
        console.log("URL Config Pattern:", config.url, "Match:", result);
        return result;
      } catch (e) {
        console.error("Invalid regex pattern:", regexStr, e);
        return false;
      }
    });
  }
});