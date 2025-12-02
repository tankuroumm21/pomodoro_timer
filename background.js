const OFFSCREEN_DOCUMENT_PATH = 'offscreen.html';

async function hasOffscreenDocument() {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH)],
  });
  return contexts.length > 0;
}

async function setupOffscreenDocument() {
  if (!(await hasOffscreenDocument())) {
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_DOCUMENT_PATH,
      reasons: ['AUDIO_PLAYBACK'],
      justification: 'Alarm sound playback',
    });
  }
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === 'pomodoroTimer') {
        // 通知を表示
        chrome.notifications.create('timerNotification', {
            type: 'basic',
            iconUrl: 'icons/icon48.png',
            title: '時間になりました',
            message: '設定したタイマーが終了しました',
            priority: 2
        });

        // Offscreenドキュメントをセットアップし、音声を再生
        await setupOffscreenDocument();
        const { volume } = await chrome.storage.local.get('volume'); // 保存された音量を読み込む
        chrome.runtime.sendMessage({ type: 'playAlarm', volume: volume || 0.8 }); // デフォルト値も指定

        // storage の状態をリセット
        await chrome.storage.local.set({
            startTimestamp: null,
            duration: null,
            running: false
        });
    }
});
