document.addEventListener('DOMContentLoaded', async () => {
    const mainView = document.getElementById('mainView');
    const settingsView = document.getElementById('settingsView');
    const settingsButton = document.getElementById('settingsButton'); // h1 内に移動
    const backButton = document.getElementById('backButton');
    const saveSettingsButton = document.getElementById('saveSettingsButton');
    const themeToggleButton = document.getElementById('themeToggleButton'); // h1 内に移動

    const workMinutesInput = document.getElementById('workMinutesInput');
    const startButton = document.getElementById('startButton');
    const countdownDisplay = document.getElementById('countdownDisplay');

    const workTimeInput = document.getElementById('workTimeInput');
    const breakTimeInput = document.getElementById('breakTimeInput');
    const volumeRange = document.getElementById('volumeRange');

    let countdownInterval;
    let currentMode = 'work'; // 'work' or 'break'

    // デフォルト設定
    const defaultSettings = {
        workTime: 25,
        breakTime: 5,
        volume: 0.8,
        theme: 'auto' // 'auto', 'light', 'dark'
    };
    let userSettings = {};

    // 設定を読み込む
    async function loadSettings() {
        const storedSettings = await chrome.storage.local.get(['workTime', 'breakTime', 'volume', 'theme']);
        userSettings = { ...defaultSettings, ...storedSettings };

        workTimeInput.value = userSettings.workTime;
        breakTimeInput.value = userSettings.breakTime;
        volumeRange.value = userSettings.volume;
        workMinutesInput.value = userSettings.workTime;

        applyTheme(userSettings.theme);
    }

    // 設定を保存する
    async function saveSettings() {
        userSettings.workTime = parseInt(workTimeInput.value);
        userSettings.breakTime = parseInt(breakTimeInput.value);
        userSettings.volume = parseFloat(volumeRange.value);

        await chrome.storage.local.set({
            workTime: userSettings.workTime,
            breakTime: userSettings.breakTime,
            volume: userSettings.volume
        });
        updateWorkMinutesInput();
        alert('設定を保存しました！');
    }

    // テーマを適用する
    function applyTheme(theme) {
        if (theme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            themeToggleButton.textContent = '☀️'; // ライトモードアイコン
        } else if (theme === 'light') {
            document.documentElement.setAttribute('data-theme', 'light');
            themeToggleButton.textContent = '🌙'; // ダークモードアイコン
        } else { // 'auto' (システムの prefers-color-scheme に従う)
            document.documentElement.removeAttribute('data-theme');
            themeToggleButton.textContent = '💡'; // 自動モードアイコン
        }
        userSettings.theme = theme;
        chrome.storage.local.set({ theme: theme });
    }

    // テーマを切り替える
    themeToggleButton.addEventListener('click', () => {
        let newTheme;
        if (userSettings.theme === 'auto') {
            newTheme = 'light';
        } else if (userSettings.theme === 'light') {
            newTheme = 'dark';
        } else {
            newTheme = 'auto';
        }
        applyTheme(newTheme);
    });

    // 作業時間入力フィールドを更新
    function updateWorkMinutesInput() {
        workMinutesInput.value = userSettings.workTime;
    }

    // 時間を mm:ss 形式にフォーマットするヘルパー関数
    function formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }

    // カウントダウン表示を更新する関数
    async function updateCountdownDisplay() {
        const { startTimestamp, duration, running } = await chrome.storage.local.get(['startTimestamp', 'duration', 'running']);

        if (running && startTimestamp && duration) {
            const elapsedTime = Date.now() - startTimestamp;
            const remainingTimeMs = duration - elapsedTime;
            const remainingSeconds = Math.max(0, Math.floor(remainingTimeMs / 1000));

            countdownDisplay.textContent = formatTime(remainingSeconds);
            // countdownDisplay.classList.remove('hidden'); // 常時表示
            workMinutesInput.disabled = true;
            startButton.disabled = true;

            if (remainingSeconds <= 0) {
                clearInterval(countdownInterval);
                countdownDisplay.textContent = '00:00';
                await chrome.storage.local.set({ running: false });
                workMinutesInput.disabled = false;
                startButton.disabled = false;

                // タイマー終了後にモードを切り替えるロジック (オプション)
                // if (currentMode === 'work') {
                //     currentMode = 'break';
                //     workMinutesInput.value = userSettings.breakTime;
                //     alert('休憩時間です！');
                // } else {
                //     currentMode = 'work';
                //     workMinutesInput.value = userSettings.workTime;
                //     alert('作業時間です！');
                // }
            }
        } else {
            countdownDisplay.textContent = formatTime(currentMode === 'work' ? userSettings.workTime * 60 : userSettings.breakTime * 60);
            // countdownDisplay.classList.remove('hidden'); // 常時表示
            workMinutesInput.disabled = false;
            startButton.disabled = false;
        }
    }

    // Startボタンのクリックイベント
    startButton.addEventListener('click', async () => {
        const minutes = parseInt(workMinutesInput.value);
        if (isNaN(minutes) || minutes <= 0) {
            alert('1分以上の有効な分数を入力してください。');
            return;
        }

        const durationMs = minutes * 60 * 1000;
        const startTimestamp = Date.now();

        await chrome.storage.local.set({
            startTimestamp: startTimestamp,
            duration: durationMs,
            running: true,
            volume: userSettings.volume // 音量も保存
        });

        // chrome.alarms を使用してタイマーを設定
        chrome.alarms.create('pomodoroTimer', { delayInMinutes: minutes });

        // 即座にカウントダウンを開始
        clearInterval(countdownInterval);
        countdownInterval = setInterval(updateCountdownDisplay, 1000);
        updateCountdownDisplay(); // 初期表示
    });

    // 設定ボタン
    settingsButton.addEventListener('click', () => {
        mainView.classList.add('hidden');
        settingsView.classList.remove('hidden');
        workTimeInput.value = userSettings.workTime;
        breakTimeInput.value = userSettings.breakTime;
        volumeRange.value = userSettings.volume;
    });

    // 設定保存ボタン
    saveSettingsButton.addEventListener('click', saveSettings);

    // 戻るボタン
    backButton.addEventListener('click', () => {
        settingsView.classList.add('hidden');
        mainView.classList.remove('hidden');
        loadSettings(); // 設定を再読み込みして表示を更新
    });

    // 初期ロードと状態復元
    await loadSettings();
    updateCountdownDisplay();
    // 既にタイマーが実行中の場合は、インターバルを再開
    const { running } = await chrome.storage.local.get('running');
    if (running) {
        countdownInterval = setInterval(updateCountdownDisplay, 1000);
    }
});
