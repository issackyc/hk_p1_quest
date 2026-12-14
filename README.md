# 🌈 小一奇幻學園 (HK P.1 Quest Academy)

專為 **Touch Screen（iPad／平板電腦）** 與 **香港小學一年級生（6–7 歲）** 設計的互動任務、學習挑戰遊戲與獎勵管理平台。

---

## 🚀 快速啟動方法

### 方法一：在 Finder 連點兩下啟動（最簡單！）
1. 打開 `/Users/issackwok/Document/hk_p1_quest` 資料夾。
2. 連點兩下 **`start_server.command`**，伺服器會自動啟動並打開瀏覽器 `http://localhost:8080`！

### 方法二：終端機指令啟動
```bash
cd /Users/issackwok/Document/hk_p1_quest
/usr/bin/python3 server.py
```
啟動後終端機會顯示 Wi-Fi 區域網路網址（例如 `http://192.168.1.xx:8080`），同一個 Wi-Fi 下的 **iPad 或平板電腦** 用 Safari / Chrome 打開該網址即可觸控遊玩並即時同步進度！

---

## 🔐 預設體驗帳號與權限

| 身份 | 登入方式 | 帳號 / 頭像 | 預設密碼 / PIN | 權限範圍 |
| :--- | :--- | :--- | :--- | :--- |
| **小一學生** | 點選頭像 + 4位圖案數字 PIN | 🦁 樂樂 / 🐰 晴晴 / 🐼 謙謙 | `1234` | 完成日/週/月任務、玩三款挑戰遊戲、換領獎品與里程碑寶箱 |
| **超級管理員** | 右上角「家長／老師後台」 | `admin` | `admin123` | **最高權限**：管理任務、遊戲參數題庫、獎勵、**管理用戶帳號及分配權限**、系統設定與 JSON 備份 |
| **課程老師** | 右上角「家長／老師後台」 | `teacher` | `teacher123` | **協作權限 (`editor`)**：可管理任務、遊戲題庫、獎品與審批兌換，但**不可修改用戶權限或刪除管理員** |

---

## 🧩 可擴展模組化架構說明

本專案採用清晰的前後端分離與插件式架構，方便日後持續擴充新遊戲、新題型或新功能：

```text
hk_p1_quest/
├── server.py                  # 多執行緒 HTTP 與 REST API 伺服器（零外部套件依賴）
├── start_server.command       # macOS 雙擊一鍵啟動腳本
├── data/
│   └── quest.db               # SQLite 關聯式資料庫（自動建立並持久化儲存所有資料）
├── backend/
│   ├── auth.py                # PBKDF2 密碼/PIN 雜湊與 RBAC 角色權限表 (student / editor / admin)
│   ├── db.py                  # 資料庫結構定義與香港小一預設種子資料
│   └── routes.py              # REST API 路由控制器
└── public/
    ├── index.html             # 觸控優先響應式前端外殼
    ├── css/styles.css         # 高對比繽紛立體按鍵樣式（參考 Khan Academy Kids / ClassDojo）
    └── js/
        ├── api.js             # 前端 API 通訊模組
        ├── audio.js           # Web Audio 輕鬆木琴背景音樂 + 音效 + 粵語(zh-HK)/英語(en-GB) 語音朗讀
        ├── app.js             # 學生樂園主控制器（日/週/月任務、挑戰樂園、雙層獎勵）
        ├── admin.js           # 全功能管理員後台控制中心
        └── games/
            ├── registry.js    # 遊戲插件註冊表（未來新增第 4 款遊戲只需在此註冊即可！）
            ├── mathMonster.js # 遊戲 1：九九乘法／小一算術打怪獸（含蘋果陣列圖解提示）
            ├── englishMatch.js# 遊戲 2：英文單字消消樂（含真人發音朗讀）
            └── chineseSentence.js # 遊戲 3：中文作句小火車（免打字觸控詞語卡重組）
```
