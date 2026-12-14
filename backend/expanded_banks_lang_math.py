"""Expanded Question Banks (+100 Chinese Radical, +100 English Phonics, +105 Harder Math Market, +45 Math Monster)."""

EXTRA_CHINESE_RADICALS = [
    # Stage 1: 初階 (+34)
    (1, {"radical": "氵", "radical_meaning": "與水有關", "target_char": "江", "word_example": "長江", "emoji": "🌊", "part": "工", "distractors": ["土", "上", "王"]}),
    (1, {"radical": "氵", "radical_meaning": "與水有關", "target_char": "湖", "word_example": "湖泊", "emoji": "🏞️", "part": "胡", "distractors": ["古", "月", "故"]}),
    (1, {"radical": "氵", "radical_meaning": "與水有關", "target_char": "游", "word_example": "游泳", "emoji": "🏊", "part": "斿", "distractors": ["方", "放", "於"]}),
    (1, {"radical": "氵", "radical_meaning": "與水有關", "target_char": "泳", "word_example": "泳池", "emoji": "🏊", "part": "永", "distractors": ["水", "冰", "求"]}),
    (1, {"radical": "氵", "radical_meaning": "與水有關", "target_char": "汽", "word_example": "汽水", "emoji": "🥤", "part": "气", "distractors": ["乞", "吃", "氣"]}),
    (1, {"radical": "氵", "radical_meaning": "與水有關", "target_char": "沙", "word_example": "沙灘", "emoji": "🏖️", "part": "少", "distractors": ["小", "水", "步"]}),
    (1, {"radical": "氵", "radical_meaning": "與水有關", "target_char": "池", "word_example": "池塘", "emoji": "🦆", "part": "也", "distractors": ["他", "地", "她"]}),
    (1, {"radical": "木", "radical_meaning": "與樹木有關", "target_char": "樹", "word_example": "大樹", "emoji": "🌳", "part": "尌", "distractors": ["對", "村", "寸"]}),
    (1, {"radical": "木", "radical_meaning": "與樹木有關", "target_char": "村", "word_example": "鄉村", "emoji": "🏡", "part": "寸", "distractors": ["才", "十", "七"]}),
    (1, {"radical": "木", "radical_meaning": "與樹木有關", "target_char": "杯", "word_example": "水杯", "emoji": "🥤", "part": "不", "distractors": ["下", "上", "正"]}),
    (1, {"radical": "木", "radical_meaning": "與樹木有關", "target_char": "枝", "word_example": "樹枝", "emoji": "🌿", "part": "支", "distractors": ["友", "反", "又"]}),
    (1, {"radical": "木", "radical_meaning": "與樹木有關", "target_char": "桃", "word_example": "桃子", "emoji": "🍑", "part": "兆", "distractors": ["逃", "跳", "北"]}),
    (1, {"radical": "木", "radical_meaning": "與樹木有關", "target_char": "松", "word_example": "松樹", "emoji": "🌲", "part": "公", "distractors": ["八", "台", "分"]}),
    (1, {"radical": "木", "radical_meaning": "與樹木有關", "target_char": "橋", "word_example": "大橋", "emoji": "🌉", "part": "喬", "distractors": ["高", "天", "大"]}),
    (1, {"radical": "口", "radical_meaning": "與嘴巴有關", "target_char": "喝", "word_example": "喝水", "emoji": "💧", "part": "曷", "distractors": ["日", "句", "渴"]}),
    (1, {"radical": "口", "radical_meaning": "與嘴巴有關", "target_char": "吹", "word_example": "吹風", "emoji": "💨", "part": "欠", "distractors": ["人", "次", "歡"]}),
    (1, {"radical": "口", "radical_meaning": "與嘴巴有關", "target_char": "咬", "word_example": "咬一口", "emoji": "🍎", "part": "交", "distractors": ["文", "父", "校"]}),
    (1, {"radical": "口", "radical_meaning": "與嘴巴有關", "target_char": "哭", "word_example": "哭泣", "emoji": "😢", "part": "犬", "distractors": ["大", "太", "天"]}),
    (1, {"radical": "口", "radical_meaning": "與嘴巴有關", "target_char": "嗎", "word_example": "好嗎", "emoji": "❓", "part": "馬", "distractors": ["鳥", "媽", "烏"]}),
    (1, {"radical": "口", "radical_meaning": "與嘴巴有關", "target_char": "味", "word_example": "味道", "emoji": "😋", "part": "未", "distractors": ["末", "木", "本"]}),
    (1, {"radical": "亻", "radical_meaning": "與人有關", "target_char": "他", "word_example": "他們", "emoji": "👦", "part": "也", "distractors": ["池", "地", "她"]}),
    (1, {"radical": "亻", "radical_meaning": "與人有關", "target_char": "們", "word_example": "我們", "emoji": "👫", "part": "門", "distractors": ["問", "間", "日"]}),
    (1, {"radical": "亻", "radical_meaning": "與人有關", "target_char": "住", "word_example": "居住", "emoji": "🏠", "part": "主", "distractors": ["王", "玉", "土"]}),
    (1, {"radical": "亻", "radical_meaning": "與人有關", "target_char": "作", "word_example": "作業", "emoji": "📝", "part": "乍", "distractors": ["昨", "怎", "上"]}),
    (1, {"radical": "亻", "radical_meaning": "與人有關", "target_char": "體", "word_example": "身體", "emoji": "🏃", "part": "豊", "distractors": ["豐", "豆", "曲"]}),
    (1, {"radical": "女", "radical_meaning": "與女性有關", "target_char": "姐", "word_example": "姐姐", "emoji": "👧", "part": "且", "distractors": ["目", "日", "月"]}),
    (1, {"radical": "女", "radical_meaning": "與女性有關", "target_char": "妹", "word_example": "妹妹", "emoji": "👧", "part": "未", "distractors": ["末", "木", "本"]}),
    (1, {"radical": "女", "radical_meaning": "與女性有關", "target_char": "奶", "word_example": "牛奶", "emoji": "🥛", "part": "乃", "distractors": ["及", "力", "刀"]}),
    (1, {"radical": "女", "radical_meaning": "與女性有關", "target_char": "好", "word_example": "美好", "emoji": "👍", "part": "子", "distractors": ["了", "字", "孔"]}),
    (1, {"radical": "女", "radical_meaning": "與女性有關", "target_char": "她", "word_example": "她們", "emoji": "👩", "part": "也", "distractors": ["他", "地", "池"]}),
    (1, {"radical": "日", "radical_meaning": "與太陽時間有關", "target_char": "明", "word_example": "明天", "emoji": "🌅", "part": "月", "distractors": ["目", "用", "朋"]}),
    (1, {"radical": "日", "radical_meaning": "與太陽時間有關", "target_char": "早", "word_example": "早晨", "emoji": "☀️", "part": "十", "distractors": ["干", "千", "土"]}),
    (1, {"radical": "日", "radical_meaning": "與太陽時間有關", "target_char": "晚", "word_example": "晚上", "emoji": "🌙", "part": "免", "distractors": ["兔", "力", "刀"]}),
    (1, {"radical": "日", "radical_meaning": "與太陽時間有關", "target_char": "星", "word_example": "星星", "emoji": "⭐", "part": "生", "distractors": ["牛", "先", "土"]}),
    # Stage 2: 標準 (+33)
    (2, {"radical": "艹", "radical_meaning": "與植物有關", "target_char": "茶", "word_example": "茶葉", "emoji": "🍵", "part": "余", "distractors": ["人", "木", "禾"]}),
    (2, {"radical": "艹", "radical_meaning": "與植物有關", "target_char": "菜", "word_example": "蔬菜", "emoji": "🥬", "part": "采", "distractors": ["彩", "木", "米"]}),
    (2, {"radical": "艹", "radical_meaning": "與植物有關", "target_char": "葉", "word_example": "樹葉", "emoji": "🍃", "part": "枼", "distractors": ["世", "木", "林"]}),
    (2, {"radical": "艹", "radical_meaning": "與植物有關", "target_char": "苗", "word_example": "幼苗", "emoji": "🌱", "part": "田", "distractors": ["由", "甲", "申"]}),
    (2, {"radical": "艹", "radical_meaning": "與植物有關", "target_char": "芽", "word_example": "發芽", "emoji": "🌱", "part": "牙", "distractors": ["穿", "樂", "才"]}),
    (2, {"radical": "艹", "radical_meaning": "與植物有關", "target_char": "藍", "word_example": "藍天", "emoji": "🔵", "part": "監", "distractors": ["籃", "皿", "血"]}),
    (2, {"radical": "扌", "radical_meaning": "與手動作有關", "target_char": "拉", "word_example": "拉手", "emoji": "🤝", "part": "立", "distractors": ["位", "辛", "文"]}),
    (2, {"radical": "扌", "radical_meaning": "與手動作有關", "target_char": "推", "word_example": "推門", "emoji": "🚪", "part": "隹", "distractors": ["住", "進", "誰"]}),
    (2, {"radical": "扌", "radical_meaning": "與手動作有關", "target_char": "找", "word_example": "尋找", "emoji": "🔍", "part": "戈", "distractors": ["我", "成", "戊"]}),
    (2, {"radical": "扌", "radical_meaning": "與手動作有關", "target_char": "拾", "word_example": "收拾", "emoji": "🎒", "part": "合", "distractors": ["給", "答", "拿"]}),
    (2, {"radical": "扌", "radical_meaning": "與手動作有關", "target_char": "捉", "word_example": "捉迷藏", "emoji": "🙈", "part": "足", "distractors": ["走", "是", "定"]}),
    (2, {"radical": "扌", "radical_meaning": "與手動作有關", "target_char": "擦", "word_example": "擦膠", "emoji": "🧽", "part": "察", "distractors": ["祭", "家", "安"]}),
    (2, {"radical": "訁", "radical_meaning": "與語言說話有關", "target_char": "話", "word_example": "說話", "emoji": "💬", "part": "舌", "distractors": ["古", "千", "活"]}),
    (2, {"radical": "訁", "radical_meaning": "與語言說話有關", "target_char": "語", "word_example": "詞語", "emoji": "📖", "part": "吾", "distractors": ["五", "口", "悟"]}),
    (2, {"radical": "訁", "radical_meaning": "與語言說話有關", "target_char": "課", "word_example": "課室", "emoji": "🏫", "part": "果", "distractors": ["棵", "顆", "木"]}),
    (2, {"radical": "訁", "radical_meaning": "與語言說話有關", "target_char": "記", "word_example": "記住", "emoji": "🧠", "part": "己", "distractors": ["已", "巳", "巴"]}),
    (2, {"radical": "訁", "radical_meaning": "與語言說話有關", "target_char": "講", "word_example": "講故事", "emoji": "📢", "part": "冓", "distractors": ["井", "再", "見"]}),
    (2, {"radical": "訁", "radical_meaning": "與語言說話有關", "target_char": "謝", "word_example": "多謝", "emoji": "🙏", "part": "射", "distractors": ["身", "寸", "謝"]}),
    (2, {"radical": "忄", "radical_meaning": "與心情有關", "target_char": "忙", "word_example": "幫忙", "emoji": "🤝", "part": "亡", "distractors": ["忘", "方", "下"]}),
    (2, {"radical": "忄", "radical_meaning": "與心情有關", "target_char": "慢", "word_example": "慢慢走", "emoji": "🐢", "part": "曼", "distractors": ["漫", "日", "又"]}),
    (2, {"radical": "忄", "radical_meaning": "與心情有關", "target_char": "怪", "word_example": "怪獸", "emoji": "👾", "part": "圣", "distractors": ["土", "又", "在"]}),
    (2, {"radical": "忄", "radical_meaning": "與心情有關", "target_char": "懂", "word_example": "明白懂事", "emoji": "💡", "part": "董", "distractors": ["重", "童", "動"]}),
    (2, {"radical": "足", "radical_meaning": "與腳動作有關", "target_char": "路", "word_example": "馬路", "emoji": "🛣️", "part": "各", "distractors": ["客", "格", "落"]}),
    (2, {"radical": "足", "radical_meaning": "與腳動作有關", "target_char": "踢", "word_example": "踢足球", "emoji": "⚽", "part": "易", "distractors": ["日", "勿", "場"]}),
    (2, {"radical": "足", "radical_meaning": "與腳動作有關", "target_char": "跟", "word_example": "跟隨", "emoji": "👣", "part": "艮", "distractors": ["良", "很", "銀"]}),
    (2, {"radical": "土", "radical_meaning": "與泥土地面有關", "target_char": "地", "word_example": "草地", "emoji": "🌿", "part": "也", "distractors": ["他", "她", "池"]}),
    (2, {"radical": "土", "radical_meaning": "與泥土地面有關", "target_char": "城", "word_example": "城市", "emoji": "🏙️", "part": "成", "distractors": ["誠", "盛", "戈"]}),
    (2, {"radical": "土", "radical_meaning": "與泥土地面有關", "target_char": "場", "word_example": "操場", "emoji": "🏟️", "part": "昜", "distractors": ["易", "湯", "楊"]}),
    (2, {"radical": "火", "radical_meaning": "與火光熱有關", "target_char": "燈", "word_example": "電燈", "emoji": "💡", "part": "登", "distractors": ["發", "豆", "丁"]}),
    (2, {"radical": "火", "radical_meaning": "與火光熱有關", "target_char": "炒", "word_example": "炒菜", "emoji": "🍳", "part": "少", "distractors": ["沙", "秒", "小"]}),
    (2, {"radical": "火", "radical_meaning": "與火光熱有關", "target_char": "烤", "word_example": "燒烤", "emoji": "🍖", "part": "考", "distractors": ["老", "巧", "土"]}),
    (2, {"radical": "雨", "radical_meaning": "與天氣降水有關", "target_char": "雪", "word_example": "白雪", "emoji": "❄️", "part": "彐", "distractors": ["山", "日", "田"]}),
    (2, {"radical": "雨", "radical_meaning": "與天氣降水有關", "target_char": "雷", "word_example": "打雷", "emoji": "⚡", "part": "田", "distractors": ["由", "甲", "日"]}),
    # Stage 3: 高階形近部首辨析 (+33)
    (3, {"radical": "目", "radical_meaning": "雙眼清澈有神（與眼睛有關）", "target_char": "睛", "word_example": "眼睛", "emoji": "👁️", "part": "青", "mode": "pick_radical", "distractors": ["氵", "日", "訁"]}),
    (3, {"radical": "蟲", "radical_meaning": "會飛的昆蟲（與蟲有關）", "target_char": "蜻", "word_example": "蜻蜓", "emoji": "🪰", "part": "青", "mode": "pick_radical", "distractors": ["目", "氵", "忄"]}),
    (3, {"radical": "足", "radical_meaning": "用腳快速跑（與腳有關）", "target_char": "跑", "word_example": "跑步", "emoji": "🏃", "part": "包", "mode": "pick_radical", "distractors": ["扌", "氵", "飠"]}),
    (3, {"radical": "火", "radical_meaning": "點火放煙花鞭炮（與火有關）", "target_char": "炮", "word_example": "鞭炮", "emoji": "🧨", "part": "包", "mode": "pick_radical", "distractors": ["氵", "扌", "足"]}),
    (3, {"radical": "衣", "radical_meaning": "長袍衣服（與衣服有關）", "target_char": "袍", "word_example": "長袍", "emoji": "👘", "part": "包", "mode": "pick_radical", "distractors": ["氵", "扌", "火"]}),
    (3, {"radical": "氵", "radical_meaning": "水池清澈見底（與水有關）", "target_char": "池", "word_example": "水池", "emoji": "🏊", "part": "也", "mode": "pick_radical", "distractors": ["土", "亻", "女"]}),
    (3, {"radical": "土", "radical_meaning": "大地的泥土（與土地有關）", "target_char": "地", "word_example": "大地", "emoji": "🌍", "part": "也", "mode": "pick_radical", "distractors": ["氵", "亻", "女"]}),
    (3, {"radical": "亻", "radical_meaning": "男性的他（與人有關）", "target_char": "他", "word_example": "他們", "emoji": "👦", "part": "也", "mode": "pick_radical", "distractors": ["女", "土", "氵"]}),
    (3, {"radical": "女", "radical_meaning": "女性的她（與女有關）", "target_char": "她", "word_example": "她們", "emoji": "👧", "part": "也", "mode": "pick_radical", "distractors": ["亻", "土", "氵"]}),
    (3, {"radical": "氵", "radical_meaning": "口渴想喝水（與水有關）", "target_char": "渴", "word_example": "口渴", "emoji": "🥵", "part": "曷", "mode": "pick_radical", "distractors": ["口", "日", "火"]}),
    (3, {"radical": "口", "radical_meaning": "用嘴巴喝水（與口有關）", "target_char": "喝", "word_example": "喝水", "emoji": "🥤", "part": "曷", "mode": "pick_radical", "distractors": ["氵", "日", "火"]}),
    (3, {"radical": "木", "radical_meaning": "楓葉樹（與樹木有關）", "target_char": "楓", "word_example": "楓葉", "emoji": "🍁", "part": "風", "mode": "pick_radical", "distractors": ["氵", "火", "艹"]}),
    (3, {"radical": "亻", "radical_meaning": "好夥伴一起玩（與人有關）", "target_char": "伴", "word_example": "夥伴", "emoji": "👫", "part": "半", "mode": "pick_radical", "distractors": ["扌", "氵", "木"]}),
    (3, {"radical": "扌", "radical_meaning": "用手攪拌沙律（與手有關）", "target_char": "拌", "word_example": "攪拌", "emoji": "🥗", "part": "半", "mode": "pick_radical", "distractors": ["亻", "氵", "火"]}),
    (3, {"radical": "氵", "radical_meaning": "大浪拍岸（與水有關）", "target_char": "浪", "word_example": "海浪", "emoji": "🌊", "part": "良", "mode": "pick_radical", "distractors": ["女", "犬", "月"]}),
    (3, {"radical": "女", "radical_meaning": "新娘子（與女性有關）", "target_char": "娘", "word_example": "姑娘", "emoji": "👰", "part": "良", "mode": "pick_radical", "distractors": ["氵", "犬", "木"]}),
    (3, {"radical": "犭", "radical_meaning": "大灰狼（與野獸有關）", "target_char": "狼", "word_example": "野狼", "emoji": "🐺", "part": "良", "mode": "pick_radical", "distractors": ["氵", "女", "木"]}),
    (3, {"radical": "木", "radical_meaning": "一棵大樹（與樹木有關）", "target_char": "棵", "word_example": "一棵樹", "emoji": "🌳", "part": "果", "mode": "pick_radical", "distractors": ["訁", "頁", "氵"]}),
    (3, {"radical": "訁", "radical_meaning": "上課學習（與語言有關）", "target_char": "課", "word_example": "上課", "emoji": "🏫", "part": "果", "mode": "pick_radical", "distractors": ["木", "頁", "氵"]}),
    (3, {"radical": "氵", "radical_meaning": "洗淨臉蛋（與水有關）", "target_char": "潔", "word_example": "清潔", "emoji": "✨", "part": "絜", "mode": "pick_radical", "distractors": ["糹", "木", "火"]}),
    (3, {"radical": "糹", "radical_meaning": "把鞋帶打結（與絲線有關）", "target_char": "結", "word_example": "打結", "emoji": "🎀", "part": "吉", "mode": "pick_radical", "distractors": ["氵", "口", "土"]}),
    (3, {"radical": "扌", "radical_meaning": "用手拍皮球（與手有關）", "target_char": "拍", "word_example": "拍球", "emoji": "🏀", "part": "白", "mode": "pick_radical", "distractors": ["忄", "木", "亻"]}),
    (3, {"radical": "忄", "radical_meaning": "心裏覺得害怕（與心有關）", "target_char": "怕", "word_example": "害怕", "emoji": "😨", "part": "白", "mode": "pick_radical", "distractors": ["扌", "木", "亻"]}),
    (3, {"radical": "木", "radical_meaning": "柏樹常青（與樹木有關）", "target_char": "柏", "word_example": "松柏", "emoji": "🌲", "part": "白", "mode": "pick_radical", "distractors": ["扌", "忄", "亻"]}),
    (3, {"radical": "金", "radical_meaning": "金屬做的銅鈴（與金屬有關）", "target_char": "鈴", "word_example": "門鈴", "emoji": "🔔", "part": "令", "mode": "pick_radical", "distractors": ["冫", "口", "木"]}),
    (3, {"radical": "冫", "radical_meaning": "冬天天氣寒冷（與冰冷有關）", "target_char": "冷", "word_example": "寒冷", "emoji": "🥶", "part": "令", "mode": "pick_radical", "distractors": ["金", "火", "木"]}),
    (3, {"radical": "竹", "radical_meaning": "竹製的籃子（與竹有關）", "target_char": "籃", "word_example": "籃球", "emoji": "🏀", "part": "監", "mode": "pick_radical", "distractors": ["艹", "氵", "木"]}),
    (3, {"radical": "艹", "radical_meaning": "藍色的天空（與草染有關）", "target_char": "藍", "word_example": "藍色", "emoji": "🔵", "part": "監", "mode": "pick_radical", "distractors": ["竹", "氵", "木"]}),
    (3, {"radical": "王", "radical_meaning": "珍貴的珍珠（與玉石有關）", "target_char": "珠", "word_example": "珍珠", "emoji": "🦪", "part": "朱", "mode": "pick_radical", "distractors": ["木", "蟲", "氵"]}),
    (3, {"radical": "蟲", "radical_meaning": "結網的蜘蛛（與蟲有關）", "target_char": "蛛", "word_example": "蜘蛛", "emoji": "🕷️", "part": "朱", "mode": "pick_radical", "distractors": ["王", "木", "氵"]}),
    (3, {"radical": "木", "radical_meaning": "一株小樹苗（與樹木有關）", "target_char": "株", "word_example": "一株花", "emoji": "🌷", "part": "朱", "mode": "pick_radical", "distractors": ["王", "蟲", "氵"]}),
    (3, {"radical": "亻", "radical_meaning": "誠實守信的人（與人有關）", "target_char": "信", "word_example": "信用", "emoji": "✉️", "part": "言", "mode": "pick_radical", "distractors": ["氵", "木", "火"]}),
    (3, {"radical": "氵", "radical_meaning": "溫暖的溫泉（與水有關）", "target_char": "溫", "word_example": "溫暖", "emoji": "♨️", "part": "昷", "mode": "pick_radical", "distractors": ["火", "木", "土"]}),
]

EXTRA_ENGLISH_PHONICS = [
    # Stage 1: 初階 CVC & 3-letter words (+34)
    (1, {"word": "bag", "meaning": "袋", "emoji": "👜", "phonics": "b - a - g", "chunks": ["b", "a", "g"]}),
    (1, {"word": "bat", "meaning": "蝙蝠", "emoji": "🦇", "phonics": "b - a - t", "chunks": ["b", "a", "t"]}),
    (1, {"word": "bee", "meaning": "蜜蜂", "emoji": "🐝", "phonics": "b - ee", "chunks": ["b", "e", "e"]}),
    (1, {"word": "boy", "meaning": "男仔", "emoji": "👦", "phonics": "b - oy", "chunks": ["b", "o", "y"]}),
    (1, {"word": "car", "meaning": "私家車", "emoji": "🚗", "phonics": "c - ar", "chunks": ["c", "a", "r"]}),
    (1, {"word": "cow", "meaning": "乳牛", "emoji": "🐮", "phonics": "c - ow", "chunks": ["c", "o", "w"]}),
    (1, {"word": "dad", "meaning": "爸爸", "emoji": "👨", "phonics": "d - a - d", "chunks": ["d", "a", "d"]}),
    (1, {"word": "ear", "meaning": "耳朵", "emoji": "👂", "phonics": "ear", "chunks": ["e", "a", "r"]}),
    (1, {"word": "egg", "meaning": "雞蛋", "emoji": "🥚", "phonics": "e - gg", "chunks": ["e", "g", "g"]}),
    (1, {"word": "eye", "meaning": "眼睛", "emoji": "👁️", "phonics": "eye", "chunks": ["e", "y", "e"]}),
    (1, {"word": "fan", "meaning": "風扇", "emoji": "🌀", "phonics": "f - a - n", "chunks": ["f", "a", "n"]}),
    (1, {"word": "fox", "meaning": "狐狸", "emoji": "🦊", "phonics": "f - o - x", "chunks": ["f", "o", "x"]}),
    (1, {"word": "ham", "meaning": "火腿", "emoji": "🍖", "phonics": "h - a - m", "chunks": ["h", "a", "m"]}),
    (1, {"word": "hen", "meaning": "母雞", "emoji": "🐔", "phonics": "h - e - n", "chunks": ["h", "e", "n"]}),
    (1, {"word": "hot", "meaning": "熱", "emoji": "🔥", "phonics": "h - o - t", "chunks": ["h", "o", "t"]}),
    (1, {"word": "ice", "meaning": "冰塊", "emoji": "🧊", "phonics": "i - ce", "chunks": ["i", "c", "e"]}),
    (1, {"word": "jam", "meaning": "果醬", "emoji": "🍯", "phonics": "j - a - m", "chunks": ["j", "a", "m"]}),
    (1, {"word": "jet", "meaning": "噴射機", "emoji": "✈️", "phonics": "j - e - t", "chunks": ["j", "e", "t"]}),
    (1, {"word": "key", "meaning": "鎖匙", "emoji": "🔑", "phonics": "k - ey", "chunks": ["k", "e", "y"]}),
    (1, {"word": "leg", "meaning": "腿", "emoji": "🦵", "phonics": "l - e - g", "chunks": ["l", "e", "g"]}),
    (1, {"word": "map", "meaning": "地圖", "emoji": "🗺️", "phonics": "m - a - p", "chunks": ["m", "a", "p"]}),
    (1, {"word": "mom", "meaning": "媽媽", "emoji": "👩", "phonics": "m - o - m", "chunks": ["m", "o", "m"]}),
    (1, {"word": "net", "meaning": "網", "emoji": "🥅", "phonics": "n - e - t", "chunks": ["n", "e", "t"]}),
    (1, {"word": "nut", "meaning": "堅果", "emoji": "🥜", "phonics": "n - u - t", "chunks": ["n", "u", "t"]}),
    (1, {"word": "owl", "meaning": "貓頭鷹", "emoji": "🦉", "phonics": "ow - l", "chunks": ["o", "w", "l"]}),
    (1, {"word": "pan", "meaning": "煎鍋", "emoji": "🍳", "phonics": "p - a - n", "chunks": ["p", "a", "n"]}),
    (1, {"word": "pie", "meaning": "批", "emoji": "🥧", "phonics": "p - ie", "chunks": ["p", "i", "e"]}),
    (1, {"word": "pot", "meaning": "鍋", "emoji": "🍲", "phonics": "p - o - t", "chunks": ["p", "o", "t"]}),
    (1, {"word": "rat", "meaning": "老鼠", "emoji": "🐀", "phonics": "r - a - t", "chunks": ["r", "a", "t"]}),
    (1, {"word": "run", "meaning": "跑", "emoji": "🏃", "phonics": "r - u - n", "chunks": ["r", "u", "n"]}),
    (1, {"word": "six", "meaning": "六", "emoji": "6️⃣", "phonics": "s - i - x", "chunks": ["s", "i", "x"]}),
    (1, {"word": "tea", "meaning": "茶", "emoji": "🍵", "phonics": "t - ea", "chunks": ["t", "e", "a"]}),
    (1, {"word": "toy", "meaning": "玩具", "emoji": "🧸", "phonics": "t - oy", "chunks": ["t", "o", "y"]}),
    (1, {"word": "zoo", "meaning": "動物園", "emoji": "🦁", "phonics": "z - oo", "chunks": ["z", "o", "o"]}),
    # Stage 2: 標準 4-5 letter words (+33)
    (2, {"word": "ball", "meaning": "波／球", "emoji": "⚽", "phonics": "b - all", "chunks": ["b", "a", "l", "l"]}),
    (2, {"word": "bear", "meaning": "熊仔", "emoji": "🐻", "phonics": "b - ear", "chunks": ["b", "e", "a", "r"]}),
    (2, {"word": "bell", "meaning": "鈴鐺", "emoji": "🔔", "phonics": "b - e - ll", "chunks": ["b", "e", "ll"]}),
    (2, {"word": "bike", "meaning": "單車", "emoji": "🚲", "phonics": "b - i - ke", "chunks": ["b", "i", "k", "e"]}),
    (2, {"word": "bird", "meaning": "小鳥", "emoji": "🐦", "phonics": "b - ir - d", "chunks": ["b", "ir", "d"]}),
    (2, {"word": "blue", "meaning": "藍色", "emoji": "🔵", "phonics": "bl - ue", "chunks": ["b", "l", "u", "e"]}),
    (2, {"word": "boat", "meaning": "小船", "emoji": "⛵", "phonics": "b - oa - t", "chunks": ["b", "oa", "t"]}),
    (2, {"word": "coat", "meaning": "外套", "emoji": "🧥", "phonics": "c - oa - t", "chunks": ["c", "oa", "t"]}),
    (2, {"word": "corn", "meaning": "粟米", "emoji": "🌽", "phonics": "c - or - n", "chunks": ["c", "or", "n"]}),
    (2, {"word": "crab", "meaning": "螃蟹", "emoji": "🦀", "phonics": "cr - a - b", "chunks": ["c", "r", "a", "b"]}),
    (2, {"word": "desk", "meaning": "書枱", "emoji": "🪵", "phonics": "d - e - sk", "chunks": ["d", "e", "s", "k"]}),
    (2, {"word": "door", "meaning": "門", "emoji": "🚪", "phonics": "d - oor", "chunks": ["d", "oo", "r"]}),
    (2, {"word": "drum", "meaning": "鼓", "emoji": "🥁", "phonics": "dr - u - m", "chunks": ["d", "r", "u", "m"]}),
    (2, {"word": "fire", "meaning": "火", "emoji": "🔥", "phonics": "f - i - re", "chunks": ["f", "i", "r", "e"]}),
    (2, {"word": "flag", "meaning": "旗幟", "emoji": "🚩", "phonics": "fl - a - g", "chunks": ["f", "l", "a", "g"]}),
    (2, {"word": "foot", "meaning": "腳", "emoji": "🦶", "phonics": "f - oo - t", "chunks": ["f", "oo", "t"]}),
    (2, {"word": "gift", "meaning": "禮物", "emoji": "🎁", "phonics": "g - i - ft", "chunks": ["g", "i", "f", "t"]}),
    (2, {"word": "girl", "meaning": "女仔", "emoji": "👧", "phonics": "g - ir - l", "chunks": ["g", "ir", "l"]}),
    (2, {"word": "goat", "meaning": "山羊", "emoji": "🐐", "phonics": "g - oa - t", "chunks": ["g", "oa", "t"]}),
    (2, {"word": "hand", "meaning": "手", "emoji": "✋", "phonics": "h - a - nd", "chunks": ["h", "a", "n", "d"]}),
    (2, {"word": "home", "meaning": "家", "emoji": "🏠", "phonics": "h - o - me", "chunks": ["h", "o", "m", "e"]}),
    (2, {"word": "jump", "meaning": "跳", "emoji": "🦘", "phonics": "j - u - mp", "chunks": ["j", "u", "m", "p"]}),
    (2, {"word": "king", "meaning": "國王", "emoji": "🤴", "phonics": "k - i - ng", "chunks": ["k", "i", "ng"]}),
    (2, {"word": "kite", "meaning": "風箏", "emoji": "🪁", "phonics": "k - i - te", "chunks": ["k", "i", "t", "e"]}),
    (2, {"word": "leaf", "meaning": "樹葉", "emoji": "🍃", "phonics": "l - ea - f", "chunks": ["l", "ea", "f"]}),
    (2, {"word": "lion", "meaning": "獅子", "emoji": "🦁", "phonics": "li - on", "chunks": ["l", "i", "o", "n"]}),
    (2, {"word": "nose", "meaning": "鼻子", "emoji": "👃", "phonics": "n - o - se", "chunks": ["n", "o", "s", "e"]}),
    (2, {"word": "park", "meaning": "公園", "emoji": "🏞️", "phonics": "p - ar - k", "chunks": ["p", "ar", "k"]}),
    (2, {"word": "pear", "meaning": "雪梨", "emoji": "🍐", "phonics": "p - ear", "chunks": ["p", "e", "a", "r"]}),
    (2, {"word": "pink", "meaning": "粉紅色", "emoji": "🩷", "phonics": "p - i - nk", "chunks": ["p", "i", "n", "k"]}),
    (2, {"word": "rice", "meaning": "白飯", "emoji": "🍚", "phonics": "r - i - ce", "chunks": ["r", "i", "c", "e"]}),
    (2, {"word": "ring", "meaning": "戒指", "emoji": "💍", "phonics": "r - i - ng", "chunks": ["r", "i", "ng"]}),
    (2, {"word": "snow", "meaning": "雪", "emoji": "❄️", "phonics": "sn - ow", "chunks": ["s", "n", "o", "w"]}),
    # Stage 3: 高階 Longer words (+33)
    (3, {"word": "bread", "meaning": "麵包", "emoji": "🍞", "phonics": "br - ea - d", "chunks": ["b", "r", "e", "a", "d"]}),
    (3, {"word": "chair", "meaning": "椅", "emoji": "🪑", "phonics": "ch - air", "chunks": ["c", "h", "a", "i", "r"]}),
    (3, {"word": "clock", "meaning": "時鐘", "emoji": "🕒", "phonics": "cl - o - ck", "chunks": ["c", "l", "o", "c", "k"]}),
    (3, {"word": "cloud", "meaning": "雲", "emoji": "☁️", "phonics": "cl - ou - d", "chunks": ["c", "l", "o", "u", "d"]}),
    (3, {"word": "dress", "meaning": "連身裙", "emoji": "👗", "phonics": "dr - e - ss", "chunks": ["d", "r", "e", "s", "s"]}),
    (3, {"word": "grape", "meaning": "提子", "emoji": "🍇", "phonics": "gr - a - pe", "chunks": ["g", "r", "a", "p", "e"]}),
    (3, {"word": "grass", "meaning": "草地", "emoji": "🌿", "phonics": "gr - a - ss", "chunks": ["g", "r", "a", "s", "s"]}),
    (3, {"word": "green", "meaning": "綠色", "emoji": "🟢", "phonics": "gr - ee - n", "chunks": ["g", "r", "e", "e", "n"]}),
    (3, {"word": "horse", "meaning": "馬", "emoji": "🐴", "phonics": "h - or - se", "chunks": ["h", "o", "r", "s", "e"]}),
    (3, {"word": "house", "meaning": "房子", "emoji": "🏠", "phonics": "h - ou - se", "chunks": ["h", "o", "u", "s", "e"]}),
    (3, {"word": "juice", "meaning": "果汁", "emoji": "🧃", "phonics": "j - ui - ce", "chunks": ["j", "u", "i", "c", "e"]}),
    (3, {"word": "lemon", "meaning": "檸檬", "emoji": "🍋", "phonics": "lem - on", "chunks": ["l", "e", "m", "o", "n"]}),
    (3, {"word": "mango", "meaning": "芒果", "emoji": "🥭", "phonics": "man - go", "chunks": ["m", "a", "n", "g", "o"]}),
    (3, {"word": "mouse", "meaning": "老鼠", "emoji": "🐭", "phonics": "m - ou - se", "chunks": ["m", "o", "u", "s", "e"]}),
    (3, {"word": "mouth", "meaning": "嘴巴", "emoji": "👄", "phonics": "m - ou - th", "chunks": ["m", "o", "u", "t", "h"]}),
    (3, {"word": "music", "meaning": "音樂", "emoji": "🎵", "phonics": "mu - sic", "chunks": ["m", "u", "s", "i", "c"]}),
    (3, {"word": "panda", "meaning": "熊貓", "emoji": "🐼", "phonics": "pan - da", "chunks": ["p", "a", "n", "d", "a"]}),
    (3, {"word": "peach", "meaning": "水蜜桃", "emoji": "🍑", "phonics": "p - ea - ch", "chunks": ["p", "e", "a", "c", "h"]}),
    (3, {"word": "pizza", "meaning": "薄餅", "emoji": "🍕", "phonics": "piz - za", "chunks": ["p", "i", "z", "z", "a"]}),
    (3, {"word": "plane", "meaning": "飛機", "emoji": "✈️", "phonics": "pl - a - ne", "chunks": ["p", "l", "a", "n", "e"]}),
    (3, {"word": "queen", "meaning": "皇后", "emoji": "👸", "phonics": "qu - ee - n", "chunks": ["q", "u", "e", "e", "n"]}),
    (3, {"word": "river", "meaning": "河流", "emoji": "🏞️", "phonics": "riv - er", "chunks": ["r", "i", "v", "e", "r"]}),
    (3, {"word": "robot", "meaning": "機械人", "emoji": "🤖", "phonics": "ro - bot", "chunks": ["r", "o", "b", "o", "t"]}),
    (3, {"word": "ruler", "meaning": "間尺", "emoji": "📏", "phonics": "ru - ler", "chunks": ["r", "u", "l", "e", "r"]}),
    (3, {"word": "shark", "meaning": "鯊魚", "emoji": "🦈", "phonics": "sh - ar - k", "chunks": ["s", "h", "a", "r", "k"]}),
    (3, {"word": "sheep", "meaning": "綿羊", "emoji": "🐑", "phonics": "sh - ee - p", "chunks": ["s", "h", "e", "e", "p"]}),
    (3, {"word": "shirt", "meaning": "恤衫", "emoji": "👕", "phonics": "sh - ir - t", "chunks": ["s", "h", "i", "r", "t"]}),
    (3, {"word": "shoes", "meaning": "鞋", "emoji": "👟", "phonics": "sh - oes", "chunks": ["s", "h", "o", "e", "s"]}),
    (3, {"word": "smile", "meaning": "微笑", "emoji": "😊", "phonics": "sm - i - le", "chunks": ["s", "m", "i", "l", "e"]}),
    (3, {"word": "snake", "meaning": "蛇", "emoji": "🐍", "phonics": "sn - a - ke", "chunks": ["s", "n", "a", "k", "e"]}),
    (3, {"word": "table", "meaning": "餐枱", "emoji": "🪑", "phonics": "ta - ble", "chunks": ["t", "a", "b", "l", "e"]}),
    (3, {"word": "whale", "meaning": "鯨魚", "emoji": "🐳", "phonics": "wh - a - le", "chunks": ["w", "h", "a", "l", "e"]}),
    (3, {"word": "zebra", "meaning": "斑馬", "emoji": "🦓", "phonics": "ze - bra", "chunks": ["z", "e", "b", "r", "a"]}),
]


def build_math_monster_bank():
    """45 structured Math Monster DB questions (15 per stage: Easy Add/Sub, Normal 3-Num Mult, Hard 2-Digit Mult)."""
    out = []
    # Stage 1: Easy Add/Sub (15)
    easy_pairs = [
        ("7 + 6 = ?", 13), ("9 + 5 = ?", 14), ("8 + 7 = ?", 15), ("12 + 8 = ?", 20), ("14 + 9 = ?", 23),
        ("15 - 6 = ?", 9), ("18 - 9 = ?", 9), ("20 - 7 = ?", 13), ("24 + 8 = ?", 32), ("31 - 6 = ?", 25),
        ("16 + 15 = ?", 31), ("28 - 9 = ?", 19), ("19 + 14 = ?", 33), ("35 - 12 = ?", 23), ("27 + 16 = ?", 43),
    ]
    for q, ans in easy_pairs:
        out.append((1, {"question": q, "answer": ans, "choices": sorted({ans, ans + 1, max(0, ans - 2), ans + 3})}))

    # Stage 2: Normal 3-number multiplication & 9x9 (15)
    norm_list = [
        ("2 × 3 × 4 = ?", 24), ("2 × 4 × 5 = ?", 40), ("3 × 2 × 5 = ?", 30), ("2 × 2 × 6 = ?", 24),
        ("3 × 3 × 4 = ?", 36), ("2 × 5 × 6 = ?", 60), ("4 × 2 × 4 = ?", 32), ("3 × 4 × 5 = ?", 60),
        ("2 × 3 × 7 = ?", 42), ("5 × 2 × 7 = ?", 70), ("3 × 3 × 5 = ?", 45), ("4 × 3 × 3 = ?", 36),
        ("2 × 4 × 6 = ?", 48), ("5 × 2 × 8 = ?", 80), ("3 × 2 × 9 = ?", 54),
    ]
    for q, ans in norm_list:
        out.append((2, {"question": q, "answer": ans, "choices": sorted({ans, ans + 4, max(0, ans - 2), ans + 6})}))

    # Stage 3: Hard 2-digit x 2-digit multiplication (15)
    hard_list = [
        ("11 × 12 = ?", 132), ("12 × 13 = ?", 156), ("12 × 14 = ?", 168), ("13 × 14 = ?", 182),
        ("14 × 15 = ?", 210), ("15 × 12 = ?", 180), ("15 × 16 = ?", 240), ("16 × 12 = ?", 192),
        ("17 × 11 = ?", 187), ("18 × 12 = ?", 216), ("19 × 11 = ?", 209), ("21 × 13 = ?", 273),
        ("22 × 14 = ?", 308), ("24 × 15 = ?", 360), ("25 × 16 = ?", 400),
    ]
    for q, ans in hard_list:
        out.append((3, {"question": q, "answer": ans, "choices": sorted({ans, ans + 10, ans - 10, ans + 20})}))
    return out


def build_harder_math_market_bank():
    """105 harder HKD Supermarket questions (35 Easy, 35 Normal, 35 Hard) stored in DB!"""
    items_pool = [
        ("🍎", "蘋果"), ("🥛", "鮮牛奶"), ("🍞", "方包"), ("🍌", "香蕉"), ("🍦", "雪糕"),
        ("🧃", "橙汁"), ("🍪", "曲奇餅"), ("✏️", "鉛筆盒"), ("🧸", "小熊公仔"), ("📕", "故事書"),
        ("🍇", "提子"), ("🍰", "士多啤梨蛋糕"), ("🍓", "士多啤梨"), ("🥪", "三文治"), ("🍫", "朱古力"),
    ]
    cust_pool = [("🐰", "兔仔客人"), ("🐼", "熊貓客人"), ("🦁", "獅仔客人"), ("🐱", "貓仔客人"), ("🐶", "小狗客人")]
    out = []

    # Stage 1: 初階 (35題) — 2 items total ($12–$30) OR $20 change
    for i in range(35):
        c_ico, c_name = cust_pool[i % len(cust_pool)]
        it1 = items_pool[i % len(items_pool)]
        it2 = items_pool[(i + 3) % len(items_pool)]
        if i % 2 == 0:
            p1 = (4 + (i % 8)) * 10
            p2 = (5 + ((i * 3) % 9)) * 10
            tot = p1 + p2
            out.append((1, {
                "uid": f"mk_s1_{i+1}",
                "customer_emoji": c_ico,
                "customer_name": c_name,
                "task_type": "pay",
                "items": [{"emoji": it1[0], "name": it1[1], "price10": p1}, {"emoji": it2[0], "name": it2[1], "price10": p2}],
                "paid10": 0,
                "target10": tot,
                "allow_cents": False,
                "allow_bills": True,
                "prompt": f"{c_name}買咗「{it1[1]} ${p1//10}」同「{it2[1]} ${p2//10}」，合共要收幾多錢？",
            }))
        else:
            p1 = (7 + (i % 11)) * 10
            paid = 200
            chg = paid - p1
            out.append((1, {
                "uid": f"mk_s1_{i+1}",
                "customer_emoji": c_ico,
                "customer_name": c_name,
                "task_type": "change",
                "items": [{"emoji": it1[0], "name": it1[1], "price10": p1}],
                "paid10": paid,
                "target10": chg,
                "allow_cents": False,
                "allow_bills": True,
                "prompt": f"{c_name}買咗「{it1[1]} ${p1//10}」，俾咗 $20 紙幣，應該找回幾多錢？",
            }))

    # Stage 2: 標準 (35題) — 2-3 items + $0.50 cents + $50 bill change
    for i in range(35):
        c_ico, c_name = cust_pool[(i + 1) % len(cust_pool)]
        it1 = items_pool[(i * 2) % len(items_pool)]
        it2 = items_pool[(i * 2 + 5) % len(items_pool)]
        it3 = items_pool[(i * 2 + 9) % len(items_pool)]
        if i % 3 == 0:
            p1 = (6 + (i % 9)) * 10 + 5
            p2 = (8 + (i % 7)) * 10 + 5
            tot = p1 + p2
            out.append((2, {
                "uid": f"mk_s2_{i+1}",
                "customer_emoji": c_ico,
                "customer_name": c_name,
                "task_type": "pay",
                "items": [{"emoji": it1[0], "name": it1[1], "price10": p1}, {"emoji": it2[0], "name": it2[1], "price10": p2}],
                "paid10": 0,
                "target10": tot,
                "allow_cents": True,
                "allow_bills": True,
                "prompt": f"{c_name}買咗「{it1[1]} ${p1//10}.50」同「{it2[1]} ${p2//10}.50」，合共要收幾多錢？",
            }))
        elif i % 3 == 1:
            p1 = (12 + (i % 15)) * 10 + 5
            paid = 500
            chg = paid - p1
            out.append((2, {
                "uid": f"mk_s2_{i+1}",
                "customer_emoji": c_ico,
                "customer_name": c_name,
                "task_type": "change",
                "items": [{"emoji": it1[0], "name": it1[1], "price10": p1}],
                "paid10": paid,
                "target10": chg,
                "allow_cents": True,
                "allow_bills": True,
                "prompt": f"{c_name}買咗「{it1[1]} ${p1//10}.50」，俾咗 $50 紙幣，應該找回幾多錢？",
            }))
        else:
            p1 = (5 + (i % 6)) * 10
            p2 = (6 + (i % 7)) * 10
            p3 = (4 + (i % 8)) * 10
            tot = p1 + p2 + p3
            out.append((2, {
                "uid": f"mk_s2_{i+1}",
                "customer_emoji": c_ico,
                "customer_name": c_name,
                "task_type": "pay",
                "items": [
                    {"emoji": it1[0], "name": it1[1], "price10": p1},
                    {"emoji": it2[0], "name": it2[1], "price10": p2},
                    {"emoji": it3[0], "name": it3[1], "price10": p3},
                ],
                "paid10": 0,
                "target10": tot,
                "allow_cents": False,
                "allow_bills": True,
                "prompt": f"{c_name}買咗 3 件貨品：${p1//10}、${p2//10} 同 ${p3//10}，合共幾多錢？",
            }))

    # Stage 3: 高階 (35題) — Multi-quantity + 2 items + $50/$100 change with 50 cents!
    for i in range(35):
        c_ico, c_name = cust_pool[(i + 2) % len(cust_pool)]
        it1 = items_pool[(i * 3) % len(items_pool)]
        it2 = items_pool[(i * 3 + 4) % len(items_pool)]
        if i % 2 == 0:
            # 2 items combined + paid $100 -> calculate change!
            p1 = (18 + (i % 16)) * 10 + 5
            p2 = (14 + ((i * 2) % 18)) * 10
            tot = p1 + p2
            paid = 1000  # $100
            chg = paid - tot
            out.append((3, {
                "uid": f"mk_s3_{i+1}",
                "customer_emoji": c_ico,
                "customer_name": c_name,
                "task_type": "change",
                "items": [{"emoji": it1[0], "name": it1[1], "price10": p1}, {"emoji": it2[0], "name": it2[1], "price10": p2}],
                "paid10": paid,
                "target10": chg,
                "allow_cents": True,
                "allow_bills": True,
                "prompt": f"{c_name}買咗「{it1[1]} ${p1//10}.50」同「{it2[1]} ${p2//10}」，俾咗一張 $100 紙幣，應該找回幾多錢？",
            }))
        else:
            # Buy 2 of same item + 1 other item -> total payment or $50/$100 change!
            qty = 2 + (i % 2)  # 2 or 3
            unit = (8 + (i % 8)) * 10 + 5
            p_other = (9 + (i % 9)) * 10
            tot = qty * unit + p_other
            paid = 1000
            chg = paid - tot
            out.append((3, {
                "uid": f"mk_s3_{i+1}",
                "customer_emoji": c_ico,
                "customer_name": c_name,
                "task_type": "change",
                "items": [
                    {"emoji": it1[0], "name": f"{it1[1]} × {qty}", "price10": qty * unit},
                    {"emoji": it2[0], "name": it2[1], "price10": p_other},
                ],
                "paid10": paid,
                "target10": chg,
                "allow_cents": True,
                "allow_bills": True,
                "prompt": f"{c_name}買咗 {qty} 份「{it1[1]}（每份 ${unit//10}.50）」加 1 份「{it2[1]} ${p_other//10}」，俾 $100 應找回幾多錢？",
            }))
    return out


MATH_MONSTER_BANK = build_math_monster_bank()
MATH_MARKET_105 = build_harder_math_market_bank()
