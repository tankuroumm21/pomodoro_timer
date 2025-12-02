chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'playAlarm') {
        const audio = new Audio(chrome.runtime.getURL('sound/alarm.mp3'));
        audio.volume = message.volume !== undefined ? message.volume : 0.8; // 音量を設定
        audio.play().catch(e => console.error("音声再生エラー (Offscreen):", e));
    }
});
