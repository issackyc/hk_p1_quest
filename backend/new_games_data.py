"""Rich Hong Kong Primary 1-3 Question Banks for the 4 New Subject Games:
1. chinese_radical (🀄 中文科：部首魔法師)
2. english_phonics (🔤 英文科：Phonics 拼字小火箭)
3. gs_detective    (🌍 常識科：環保與生活小偵探 - 三色回收箱分類 + 生活常識問答)
(math_market generates dynamic HKD coin/note problems + supports custom DB items)
"""

CHINESE_RADICAL_QUESTIONS = [
    # Stage 1: 初階 (常見單一部首)
    (1, {"radical": "氵", "radical_meaning": "與水有關", "target_char": "河", "word_example": "河流", "emoji": "🏞️", "part": "可", "distractors": ["口", "木", "日"]}),
    (1, {"radical": "氵", "radical_meaning": "與水有關", "target_char": "海", "word_example": "大海", "emoji": "🌊", "part": "每", "distractors": ["母", "木", "女"]}),
    (1, {"radical": "氵", "radical_meaning": "與水有關", "target_char": "洗", "word_example": "洗手", "emoji": "🧼", "part": "先", "distractors": ["生", "牛", "土"]}),
    (1, {"radical": "木", "radical_meaning": "與樹木有關", "target_char": "林", "word_example": "樹林", "emoji": "🌲", "part": "木", "distractors": ["禾", "大", "火"]}),
    (1, {"radical": "木", "radical_meaning": "與樹木有關", "target_char": "校", "word_example": "學校", "emoji": "🏫", "part": "交", "distractors": ["文", "父", "六"]}),
    (1, {"radical": "木", "radical_meaning": "與樹木有關", "target_char": "桌", "word_example": "書桌", "emoji": "🪵", "part": "卓", "distractors": ["早", "日", "古"]}),
    (1, {"radical": "口", "radical_meaning": "與嘴巴發聲有關", "target_char": "吃", "word_example": "吃飯", "emoji": "🍚", "part": "乞", "distractors": ["气", "乙", "几"]}),
    (1, {"radical": "口", "radical_meaning": "與嘴巴發聲有關", "target_char": "唱", "word_example": "唱歌", "emoji": "🎤", "part": "昌", "distractors": ["日", "明", "早"]}),
    (1, {"radical": "口", "radical_meaning": "與嘴巴發聲有關", "target_char": "叫", "word_example": "大叫", "emoji": "📢", "part": "丩", "distractors": ["斗", "十", "七"]}),
    (1, {"radical": "亻", "radical_meaning": "與人有關", "target_char": "休", "word_example": "休息", "emoji": "🛋️", "part": "木", "distractors": ["本", "禾", "大"]}),
    (1, {"radical": "亻", "radical_meaning": "與人有關", "target_char": "你", "word_example": "你好", "emoji": "👋", "part": "尔", "distractors": ["小", "示", "不"]}),
    (1, {"radical": "女", "radical_meaning": "與女性有關", "target_char": "媽", "word_example": "媽媽", "emoji": "👩", "part": "馬", "distractors": ["鳥", "烏", "為"]}),
    # Stage 2: 標準 (常用偏旁與字義)
    (2, {"radical": "艹", "radical_meaning": "與花草植物有關", "target_char": "花", "word_example": "花朵", "emoji": "🌸", "part": "化", "distractors": ["他", "比", "北"]}),
    (2, {"radical": "艹", "radical_meaning": "與花草植物有關", "target_char": "草", "word_example": "草地", "emoji": "🌿", "part": "早", "distractors": ["日", "古", "十"]}),
    (2, {"radical": "艹", "radical_meaning": "與花草植物有關", "target_char": "蘋果的蘋", "word_example": "蘋果", "emoji": "🍎", "part": "頻", "distractors": ["步", "頁", "果"], "display_target": "蘋"}),
    (2, {"radical": "扌", "radical_meaning": "與手的動作有關", "target_char": "打", "word_example": "打球", "emoji": "🏀", "part": "丁", "distractors": ["下", "干", "于"]}),
    (2, {"radical": "扌", "radical_meaning": "與手的動作有關", "target_char": "拍", "word_example": "拍手", "emoji": "👏", "part": "白", "distractors": ["百", "日", "自"]}),
    (2, {"radical": "扌", "radical_meaning": "與手的動作有關", "target_char": "掃", "word_example": "掃地", "emoji": "🧹", "part": "帚", "distractors": ["歸", "雪", "巾"]}),
    (2, {"radical": "訁", "radical_meaning": "與說話語言有關", "target_char": "說", "word_example": "說話", "emoji": "💬", "part": "兌", "distractors": ["兄", "克", "見"]}),
    (2, {"radical": "訁", "radical_meaning": "與說話語言有關", "target_char": "讀", "word_example": "讀書", "emoji": "📖", "part": "賣", "distractors": ["買", "實", "續"]}),
    (2, {"radical": "忄", "radical_meaning": "與心情感覺有關", "target_char": "快", "word_example": "快樂", "emoji": "😄", "part": "夬", "distractors": ["央", "決", "夫"]}),
    (2, {"radical": "忄", "radical_meaning": "與心情感覺有關", "target_char": "怕", "word_example": "害怕", "emoji": "😨", "part": "白", "distractors": ["百", "自", "日"]}),
    (2, {"radical": "足", "radical_meaning": "與腳部動作有關", "target_char": "跑", "word_example": "跑步", "emoji": "🏃", "part": "包", "distractors": ["抱", "飽", "句"]}),
    (2, {"radical": "足", "radical_meaning": "與腳部動作有關", "target_char": "跳", "word_example": "跳繩", "emoji": "🦘", "part": "兆", "distractors": ["桃", "逃", "北"]}),
    # Stage 3: 高階 (形近字部首辨析：清/晴/請/情、泡/跑/抱/飽 等)
    (3, {"radical": "氵", "radical_meaning": "河水很清澈（與水有關）", "target_char": "清", "word_example": "清水", "emoji": "💧", "part": "青", "mode": "pick_radical", "distractors": ["日", "訁", "忄"]}),
    (3, {"radical": "日", "radical_meaning": "出太陽的好天氣（與太陽有關）", "target_char": "晴", "word_example": "晴天", "emoji": "☀️", "part": "青", "mode": "pick_radical", "distractors": ["氵", "訁", "忄"]}),
    (3, {"radical": "訁", "radical_meaning": "有禮貌地開口邀請（與說話有關）", "target_char": "請", "word_example": "請問", "emoji": "🙏", "part": "青", "mode": "pick_radical", "distractors": ["氵", "日", "忄"]}),
    (3, {"radical": "忄", "radical_meaning": "開心的心情（與心有關）", "target_char": "情", "word_example": "心情", "emoji": "❤️", "part": "青", "mode": "pick_radical", "distractors": ["氵", "日", "訁"]}),
    (3, {"radical": "扌", "radical_meaning": "用手抱起小熊（與手有關）", "target_char": "抱", "word_example": "擁抱", "emoji": "🤗", "part": "包", "mode": "pick_radical", "distractors": ["足", "氵", "飠"]}),
    (3, {"radical": "飠", "radical_meaning": "吃飯吃得很飽（與食物有關）", "target_char": "飽", "word_example": "吃飽", "emoji": "😋", "part": "包", "mode": "pick_radical", "distractors": ["扌", "足", "氵"]}),
    (3, {"radical": "氵", "radical_meaning": "肥皂吹出泡泡（與水有關）", "target_char": "泡", "word_example": "泡泡", "emoji": "🫧", "part": "包", "mode": "pick_radical", "distractors": ["扌", "足", "飠"]}),
    (3, {"radical": "火", "radical_meaning": "用火燒烤食物（與火有關）", "target_char": "燒", "word_example": "燒烤", "emoji": "🔥", "part": "堯", "mode": "pick_radical", "distractors": ["氵", "扌", "木"]}),
    (3, {"radical": "氵", "radical_meaning": "用水澆花（與水有關）", "target_char": "澆", "word_example": "澆花", "emoji": "🚿", "part": "堯", "mode": "pick_radical", "distractors": ["火", "扌", "木"]}),
    (3, {"radical": "蟲", "radical_meaning": "在花叢飛舞的昆蟲（與蟲有關）", "target_char": "蜜", "word_example": "蜜蜂", "emoji": "🐝", "part": "宓", "mode": "pick_radical", "distractors": ["木", "氵", "艹"]}),
]

ENGLISH_PHONICS_QUESTIONS = [
    # Stage 1: 初階 CVC 3-letter words
    (1, {"word": "cat", "meaning": "貓仔", "emoji": "🐱", "phonics": "c - a - t", "chunks": ["c", "a", "t"]}),
    (1, {"word": "dog", "meaning": "小狗", "emoji": "🐶", "phonics": "d - o - g", "chunks": ["d", "o", "g"]}),
    (1, {"word": "sun", "meaning": "太陽", "emoji": "☀️", "phonics": "s - u - n", "chunks": ["s", "u", "n"]}),
    (1, {"word": "bus", "meaning": "巴士", "emoji": "🚌", "phonics": "b - u - s", "chunks": ["b", "u", "s"]}),
    (1, {"word": "bed", "meaning": "床", "emoji": "🛏️", "phonics": "b - e - d", "chunks": ["b", "e", "d"]}),
    (1, {"word": "pig", "meaning": "小豬", "emoji": "🐷", "phonics": "p - i - g", "chunks": ["p", "i", "g"]}),
    (1, {"word": "hat", "meaning": "帽", "emoji": "👒", "phonics": "h - a - t", "chunks": ["h", "a", "t"]}),
    (1, {"word": "cup", "meaning": "杯", "emoji": "🥤", "phonics": "c - u - p", "chunks": ["c", "u", "p"]}),
    (1, {"word": "pen", "meaning": "原子筆", "emoji": "🖊️", "phonics": "p - e - n", "chunks": ["p", "e", "n"]}),
    (1, {"word": "box", "meaning": "盒", "emoji": "📦", "phonics": "b - o - x", "chunks": ["b", "o", "x"]}),
    (1, {"word": "red", "meaning": "紅色", "emoji": "🔴", "phonics": "r - e - d", "chunks": ["r", "e", "d"]}),
    (1, {"word": "ten", "meaning": "十", "emoji": "🔟", "phonics": "t - e - n", "chunks": ["t", "e", "n"]}),
    # Stage 2: 標準 4-5 letter words & digraphs
    (2, {"word": "fish", "meaning": "魚仔", "emoji": "🐟", "phonics": "f - i - sh", "chunks": ["f", "i", "sh"]}),
    (2, {"word": "star", "meaning": "星星", "emoji": "⭐", "phonics": "st - ar", "chunks": ["s", "t", "a", "r"]}),
    (2, {"word": "cake", "meaning": "蛋糕", "emoji": "🍰", "phonics": "c - a - k - e", "chunks": ["c", "a", "k", "e"]}),
    (2, {"word": "book", "meaning": "書本", "emoji": "📕", "phonics": "b - oo - k", "chunks": ["b", "oo", "k"]}),
    (2, {"word": "moon", "meaning": "月亮", "emoji": "🌙", "phonics": "m - oo - n", "chunks": ["m", "oo", "n"]}),
    (2, {"word": "tree", "meaning": "大樹", "emoji": "🌳", "phonics": "tr - ee", "chunks": ["t", "r", "ee"]}),
    (2, {"word": "rain", "meaning": "落雨", "emoji": "🌧️", "phonics": "r - ai - n", "chunks": ["r", "ai", "n"]}),
    (2, {"word": "train", "meaning": "火車", "emoji": "🚂", "phonics": "tr - ai - n", "chunks": ["tr", "ai", "n"]}),
    (2, {"word": "ship", "meaning": "大船", "emoji": "🚢", "phonics": "sh - i - p", "chunks": ["sh", "i", "p"]}),
    (2, {"word": "duck", "meaning": "鴨仔", "emoji": "🦆", "phonics": "d - u - ck", "chunks": ["d", "u", "ck"]}),
    (2, {"word": "frog", "meaning": "青蛙", "emoji": "🐸", "phonics": "fr - o - g", "chunks": ["f", "r", "o", "g"]}),
    (2, {"word": "milk", "meaning": "牛奶", "emoji": "🥛", "phonics": "m - i - l - k", "chunks": ["m", "i", "l", "k"]}),
    # Stage 3: 高階 Multi-syllable & longer words
    (3, {"word": "apple", "meaning": "蘋果", "emoji": "🍎", "phonics": "ap - ple", "chunks": ["a", "p", "p", "l", "e"]}),
    (3, {"word": "rabbit", "meaning": "白兔", "emoji": "🐰", "phonics": "rab - bit", "chunks": ["r", "a", "b", "b", "i", "t"]}),
    (3, {"word": "school", "meaning": "學校", "emoji": "🏫", "phonics": "sch - oo - l", "chunks": ["s", "c", "h", "o", "o", "l"]}),
    (3, {"word": "pencil", "meaning": "鉛筆", "emoji": "✏️", "phonics": "pen - cil", "chunks": ["p", "e", "n", "c", "i", "l"]}),
    (3, {"word": "banana", "meaning": "香蕉", "emoji": "🍌", "phonics": "ba - na - na", "chunks": ["b", "a", "n", "a", "n", "a"]}),
    (3, {"word": "flower", "meaning": "花朵", "emoji": "🌸", "phonics": "flow - er", "chunks": ["f", "l", "o", "w", "e", "r"]}),
    (3, {"word": "monkey", "meaning": "馬騮", "emoji": "🐵", "phonics": "mon - key", "chunks": ["m", "o", "n", "k", "e", "y"]}),
    (3, {"word": "rainbow", "meaning": "彩虹", "emoji": "🌈", "phonics": "rain - bow", "chunks": ["r", "a", "i", "n", "b", "o", "w"]}),
    (3, {"word": "tiger", "meaning": "老虎", "emoji": "🐯", "phonics": "ti - ger", "chunks": ["t", "i", "g", "e", "r"]}),
    (3, {"word": "happy", "meaning": "開心", "emoji": "😄", "phonics": "hap - py", "chunks": ["h", "a", "p", "p", "y"]}),
    (3, {"word": "water", "meaning": "水", "emoji": "💧", "phonics": "wa - ter", "chunks": ["w", "a", "t", "e", "r"]}),
    (3, {"word": "friend", "meaning": "朋友", "emoji": "👫", "phonics": "fr - ie - nd", "chunks": ["f", "r", "i", "e", "n", "d"]}),
]

GS_DETECTIVE_QUESTIONS = [
    # Stage 1: 初階 (香港三色回收箱 + 基本衛生安全)
    (1, {"qtype": "recycle", "emoji": "📰", "item": "舊報紙與廢紙箱", "answer_bin": "blue", "explain": "香港三色回收箱口訣：「藍廢紙、黃鋁罐、啡膠樽」！報紙屬於藍色廢紙回收箱。"}),
    (1, {"qtype": "recycle", "emoji": "🥫", "item": "飲完洗乾淨嘅汽水鋁罐", "answer_bin": "yellow", "explain": "「黃鋁罐」！鋁罐同金屬罐應該放入黃色金屬回收箱。"}),
    (1, {"qtype": "recycle", "emoji": "🧴", "item": "清乾淨嘅膠水樽", "answer_bin": "brown", "explain": "「啡膠樽」！膠樽洗乾淨後應該放入啡色塑膠回收箱。"}),
    (1, {"qtype": "recycle", "emoji": "🍌", "item": "食剩嘅香蕉皮同菜葉", "answer_bin": "food", "explain": "果皮同剩菜屬於「廚餘」，可以回收轉化做肥料或能源，唔好放入三色回收箱呀！"}),
    (1, {"qtype": "quiz", "emoji": "🧼", "question": "飯前便後應該用咩方法洗手先最乾淨？", "options": ["用梘液搓手最少 20 秒", "淨係用清水沖 2 秒", "用衫袖抹乾就算"], "answer_idx": 0, "explain": "正確洗手要用梘液揉搓手掌、手背、指縫最少 20 秒，趕走細菌！"}),
    (1, {"qtype": "quiz", "emoji": "🚦", "question": "過馬路時，行人交通燈閃動「綠色人仔」代表咩？", "options": ["未開始過馬路就唔好衝出去", "快啲跑過去", "可以喺馬路中間停低玩"], "answer_idx": 0, "explain": "綠燈閃動表示好快轉紅燈，未踏出馬路就應該停低等下一次綠燈！"}),
    (1, {"qtype": "quiz", "emoji": "🦷", "question": "每日應該刷幾多次牙先可以保護牙齒？", "options": ["早晚各刷一次（共 2 次）", "一星期刷一次", "有蛀牙先刷"], "answer_idx": 0, "explain": "早晚刷牙可以清除牙菌膜，預防蛀牙！"}),
    (1, {"qtype": "quiz", "emoji": "⚡", "question": "手濕笠笠嘅時候，可以掂電掣插頭嗎？", "options": ["絕對唔可以，會觸電！", "可以，冇問題", "輕輕掂一下就得"], "answer_idx": 0, "explain": "水會導電，濕手接觸電掣非常危險，一定要先抹乾雙手！"}),
    (1, {"qtype": "quiz", "emoji": "🥗", "question": "以下邊種飲品最健康，每日應該多飲？", "options": ["清水", "汽水", "含糖果汁"], "answer_idx": 0, "explain": "清水無糖又解渴，小朋友每日應該多飲清水！"}),
    (1, {"qtype": "quiz", "emoji": "🚒", "question": "在香港遇上火警或緊急情況，應該致電邊個緊急求助電話？", "options": ["999", "1083", "1823"], "answer_idx": 0, "explain": "在香港遇到緊急事故（報警、消防、救護車）應致電 999！"}),
    # Stage 2: 標準 (健康飲食金字塔、香港生活、自然常識)
    (2, {"qtype": "recycle", "emoji": "📦", "item": "壓扁咗嘅紙皮箱", "answer_bin": "blue", "explain": "紙皮箱屬於紙類，壓扁後放入藍色廢紙回收箱，慳位又環保！"}),
    (2, {"qtype": "recycle", "emoji": "🍾", "item": "洗淨嘅洗頭水膠樽", "answer_bin": "brown", "explain": "洗頭水樽係塑膠容器，沖洗乾淨放入啡色塑膠回收箱。"}),
    (2, {"qtype": "recycle", "emoji": "🍪", "item": "食完嘅鐵餅乾罐", "answer_bin": "yellow", "explain": "鐵罐屬於金屬類，可以放入黃色金屬回收箱循環再造！"}),
    (2, {"qtype": "quiz", "emoji": "🔺", "question": "在「健康飲食金字塔」最底層（食得最多）係邊類食物？", "options": ["穀物類（例如飯、麵包、麵）", "油、鹽、糖類", "肉類和蛋類"], "answer_idx": 0, "explain": "穀物類係身體主要能量來源，在金字塔最底層，每日應該食得最多！"}),
    (2, {"qtype": "quiz", "emoji": "🌱", "question": "植物進行光合作用製造養分，最需要邊三樣嘢？", "options": ["陽光、水、空氣", "朱古力、牛奶、沙", "風扇、電視、冰塊"], "answer_idx": 0, "explain": "綠色植物需要陽光、水分同空氣（二氧化碳）先可以健康生長！"}),
    (2, {"qtype": "quiz", "emoji": "💡", "question": "離開課室或者房間時，點樣做先係環保小先鋒？", "options": ["隨手關掉電燈同冷氣", "長開電燈唔使熄", "開住冷氣再打開全部窗"], "answer_idx": 0, "explain": "隨手關燈同電器可以節約能源，減少碳排放！"}),
    (2, {"qtype": "quiz", "emoji": "🚇", "question": "在香港乘搭港鐵或巴士時，邊種行為最有禮貌？", "options": ["先讓車上乘客落車，再排隊上車", "衝入車廂霸位", "大聲播放手機影片"], "answer_idx": 0, "explain": "先落後上、排隊候車同讓座俾有需要人士，係香港好市民嘅美德！"}),
    (2, {"qtype": "quiz", "emoji": "🌪️", "question": "香港天文台發出「八號烈風或暴風信號」時，學校會點樣？", "options": ["停課，留喺安全嘅室內", "照常去海邊旅行", "照常返學上體育堂"], "answer_idx": 0, "explain": "掛八號風球風力好強，所有學校停課，大家要留喺室內保障安全！"}),
    (2, {"qtype": "quiz", "emoji": "🐸", "question": "青蛙細個住喺水裏面嘅時候叫做咩？", "options": ["蝌蚪", "毛毛蟲", "小魚苗"], "answer_idx": 0, "explain": "青蛙係兩棲動物，幼體叫「蝌蚪」，長大後會甩尾長出四肢！"}),
    (2, {"qtype": "quiz", "emoji": "🌞", "question": "香港夏天通常邊個方向吹來嘅風帶來較多雨水？", "options": ["西南風／南風（海洋吹來）", "從太空吹來嘅風", "永遠冇風"], "answer_idx": 0, "explain": "夏天海風帶來豐富水氣，令香港夏季炎熱多雨。"}),
    # Stage 3: 高階 (進階科學、香港社區與環境保護)
    (3, {"qtype": "recycle", "emoji": "🍎", "item": "食剩嘅蘋果核與茶葉渣", "answer_bin": "food", "explain": "果核與茶葉渣屬於有機廚餘，放入廚餘回收桶可製成堆肥！"}),
    (3, {"qtype": "quiz", "emoji": "🇭🇰", "question": "香港特別行政區嘅區花係邊一種花？", "options": ["洋紫荊", "向日葵", "鬱金香"], "answer_idx": 0, "explain": "洋紫荊係香港嘅區花，區旗上面都有白色洋紫荊圖案！"}),
    (3, {"qtype": "quiz", "emoji": "💧", "question": "大自然嘅「水循環」中，太陽曬熱海水令水變成水蒸氣升上天空，呢個過程叫咩？", "options": ["蒸發", "結冰", "燃燒"], "answer_idx": 0, "explain": "液態水受熱變成水蒸氣叫「蒸發」，升上高空遇冷再凝結成雲同雨！"}),
    (3, {"qtype": "quiz", "emoji": "🧲", "question": "磁石嘅「N 極（北極）」同另一塊磁石嘅「N 極」靠近時會點樣？", "options": ["互相排斥推開", "互相吸引黐實", "變成塑膠"], "answer_idx": 0, "explain": "磁石定律：「同極相斥、異極相吸」！N 極遇 N 極會互相排斥。"}),
    (3, {"qtype": "quiz", "emoji": "♻️", "question": "環保 4R 原則中，「Reduce」代表咩意思？", "options": ["減少使用（源頭減廢）", "買多啲即棄膠袋", "全部掉入堆填區"], "answer_idx": 0, "explain": "環保 4R：Reduce（減少使用）、Reuse（物盡其用）、Recycle（循環再造）、Replace（替代使用）。"}),
    (3, {"qtype": "quiz", "emoji": "🦴", "question": "人體邊個器官負責將血液泵送到全身？", "options": ["心臟", "胃部", "耳朵"], "answer_idx": 0, "explain": "心臟日夜不停跳動，將含氧血液輸送到全身每一個角落！"}),
    (3, {"qtype": "quiz", "emoji": "🌎", "question": "地球圍繞太陽公轉一圈，大約需要幾耐時間？", "options": ["一年（約 365 日）", "一日（24 小時）", "一個月（30 日）"], "answer_idx": 0, "explain": "地球自轉一圈係一日（造成日夜交替）；公轉太陽一圈係一年（造成四季變化）！"}),
    (3, {"qtype": "quiz", "emoji": "🦋", "question": "以下邊一種動物屬於「昆蟲」（有 6 隻腳、身體分頭胸腹三部分）？", "options": ["蝴蝶", "蜘蛛（有 8 隻腳）", "蚯蚓"], "answer_idx": 0, "explain": "昆蟲有 6 隻腳同頭、胸、腹三部分；蜘蛛有 8 隻腳，所以唔係昆蟲！"}),
    (3, {"qtype": "quiz", "emoji": "🏥", "question": "當有同學喺操場跌親擦損流少少血，應該點處理？", "options": ["立即通知老師，用清水清潔傷口再貼膠布", "用泥沙敷住傷口", "唔好理佢繼續跑"], "answer_idx": 0, "explain": "受傷要即刻話俾老師知，用乾淨清水沖洗傷口預防感染！"}),
    (3, {"qtype": "quiz", "emoji": "🌡️", "question": "在標準氣壓下，水喺攝氏幾多度會結成冰？", "options": ["0°C", "50°C", "100°C"], "answer_idx": 0, "explain": "水在 0°C 會結冰，在 100°C 會沸騰變成水蒸氣！"}),
]
