// ============================================================================
// 3D 動物園問答對戰遊戲 (期末專題完整版 - 單一 sketch.js 可直接執行)
// 本次更新：
// 1. 頭部臉部貼圖改為 rotateY(PI)（往右轉 90 度），讓眼睛、腮紅、嘴巴與身體/鞋尖同方向
// 2. 髮型與後腦勺自然貼合，減少側邊生硬切邊
// 3. 保留撫摸動物高清晰特寫、冰屋招牌不遮字、挑高山洞與「🔭 環顧四周 (V)」功能
// ============================================================================

// --- 全域遊戲狀態與核心變數 ---
let gameState = 'START'; // 遊戲狀態：START, CREATE, ZOO, BATTLE, PET, GAMEOVER, VICTORY
let canvas; // p5.js 畫布物件

// --- 玩家角色外觀與狀態資料 ---
let playerConfig = {
  name: '小探險家', // 玩家自訂名字
  gender: 'female', // 性別：'male' 或 'female'
  outfit: 'pants', // 女生服裝：'pants' (休閒長褲) 或 'skirt' (立體百褶裙)
  hairLength: 'long', // 頭髮長度：'long', 'medium', 'short'
  hairStyle: 'bun', // 長髮造型：'bun', 'braid', 'ponytail'
  hairColor: '#3b2314' // 頭髮顏色
};

let playerState = {
  x: 0, // 玩家 X 座標
  z: 960, // 玩家 Z 座標（起點位於入口樹林區）
  angle: Math.PI, // 玩家面向角度（Math.PI 為朝 -Z 往山洞與動物園前進；0 為朝 +Z 螢幕方向）
  walkCycle: 0, // 走路擺動計時器
  isMoving: false, // 是否正在移動
  hearts: 3, // 單場戰鬥剩餘愛心數
  scars: 0, // 累積失敗關卡數（0 ~ 5，滿 5 死亡）
  hurtTimer: 0, // 受傷動畫計時器
  attackTimer: 0 // 攻擊動畫計時器
};

// --- 攝影機與環顧四周變數 ---
let camYaw = 0; // 攝影機水平旋轉角度
let camPitch = 0.28; // 攝影機俯仰角度
let isDraggingCam = false; // 是否正在滑鼠拖曳旋轉視角
let prevMouseX = 0; // 上一幀滑鼠 X
let prevMouseY = 0; // 上一幀滑鼠 Y
let isLookingAround = false; // 是否正在執行 360° 環顧四周
let lookAroundTargetYaw = 0; // 環顧四周目標旋轉角度

// --- 鍵盤與手機方向鍵狀態 ---
let keysPressed = {};
let mobileMove = { up: false, down: false, left: false, right: false };

// --- 音效系統 (Web Audio API) ---
let audioCtx = null;
let masterGain = null;
let volumeLevel = 0.6;
let isMuted = false;

// --- 碰撞障礙物清單 ---
let worldObstacles = [];

// --- 15 種動物關卡完整資料庫（五大生態分區錯落分布） ---
const ANIMALS_DATA = [
  // 【西區：非洲大草原生態區】
  {
    id: 0, name: '獅子', en: 'Lion', status: 'unplayed',
    x: -780, z: -220, houseStyle: 'savanna', bodyScale: 1.15,
    bodyColor: '#d99b26', subColor: '#7a3b0e', eyeColor: '#f39c12',
    type: 'lion', attackStyle: 'pounce',
    voice: { baseFreq: 140, endFreq: 75, wave: 'sawtooth', duration: 0.55, pattern: [0, 0.25] },
    questions: [
      {
        q: '獅子在草原生態系中通常扮演什麼角色？',
        options: ['生產者', '初級消費者', '高級消費者', '分解者'],
        ans: 2,
        hint: '獅子是肉食性動物，位於食物鏈的頂端。',
        exp: '獅子捕食斑馬、羚羊等草食性動物，屬於食物鏈中的高級（三級以上）消費者。'
      },
      {
        q: '公獅脖子周圍濃密的「鬃毛」在生物學上的主要功能為何？',
        options: ['幫助游泳換氣', '吸引異性並保護頸部', '儲存水分過冬', '進行光合作用'],
        ans: 1,
        hint: '這是雄性第二性徵，在打鬥與求偶時很重要。',
        exp: '濃密的鬃毛能展現雄獅的健康與強壯以吸引母獅，並在與其他公獅打鬥時保護頸部要害。'
      },
      {
        q: '獅子屬於貓科動物，下列哪一項是貓科動物的共同特徵？',
        options: ['爪子可伸縮且聽覺敏銳', '終生生活在水中', '依靠鰓呼吸', '屬於變溫動物'],
        ans: 0,
        hint: '想想家裡的貓咪走路時爪子是收起來的還是露出來的？',
        exp: '貓科動物（除獵豹外）爪子皆可伸縮以保持銳利，且皆為恆溫的哺乳類動物。'
      }
    ]
  },
  {
    id: 2, name: '大象', en: 'Elephant', status: 'unplayed',
    x: -540, z: -680, houseStyle: 'savanna', bodyScale: 1.5,
    bodyColor: '#8c969e', subColor: '#ffffff', eyeColor: '#2f3640',
    type: 'elephant', attackStyle: 'stomp',
    voice: { baseFreq: 420, endFreq: 680, wave: 'sawtooth', duration: 0.65, pattern: [0] },
    questions: [
      {
        q: '大象巨大的耳朵除了聽覺外，還有什麼重要生理功能？',
        options: ['用來飛行滑翔', '散熱調節體溫', '儲存食物', '遮擋雨水'],
        ans: 1,
        hint: '非洲草原天氣炎熱，耳朵裡分布著大量微血管。',
        exp: '大象耳朵薄且微血管豐富，透過搧動耳朵可加速血液散熱，維持恆溫動物的體溫平衡。'
      },
      {
        q: '大象長長的象鼻是由哪兩個器官演化融合而成的？',
        options: ['上唇與鼻子', '下巴與舌頭', '前腳與耳朵', '門牙與鼻孔'],
        ans: 0,
        hint: '象鼻既能呼吸聞味道，也能像手一樣抓握東西。',
        exp: '象鼻由上唇與鼻子癒合延長而成，內部有超過四萬條肌肉，兼具呼吸、嗅覺與抓握功能。'
      },
      {
        q: '大象常用來防禦的長牙（象牙），在解剖學上是哪一種牙齒？',
        options: ['犬齒', '臼齒', '上顎門齒', '智齒'],
        ans: 2,
        hint: '人類微笑時最前面露出的牙齒就是這一種。',
        exp: '象牙其實是大象特化伸長的上顎第二門齒，終生都會持續生長。'
      }
    ]
  },
  {
    id: 5, name: '長頸鹿', en: 'Giraffe', status: 'unplayed',
    x: -860, z: -560, houseStyle: 'savanna', bodyScale: 1.38,
    bodyColor: '#f7b731', subColor: '#88540b', eyeColor: '#2c1e16',
    type: 'giraffe', attackStyle: 'headbutt',
    voice: { baseFreq: 190, endFreq: 165, wave: 'sine', duration: 0.6, pattern: [0] },
    questions: [
      {
        q: '長頸鹿擁有這麼長的脖子，請問牠的頸椎骨一共有幾節？',
        options: ['7 節（和人類一樣）', '25 節', '50 節', '100 節'],
        ans: 0,
        hint: '幾乎所有哺乳類動物的頸椎數量都是相同的！',
        exp: '長頸鹿與人類、老鼠一樣只有 7 節頸椎，只是每一節頸椎骨都特別延長（可達 25 公分以上）。'
      },
      {
        q: '長頸鹿要把血液打到高高在上的腦部，牠的心臟與血壓有什麼特點？',
        options: ['血壓極高，約為人類的兩倍', '沒有心臟', '血壓比人類低很多', '血液是藍色的'],
        ans: 0,
        hint: '根據物理液體壓力公式 P = hdg，高度越高需要越大的推力。',
        exp: '長頸鹿心臟肌肉厚實，血壓高達人類的兩倍以上，才能克服重力將血液輸送至頭部。'
      },
      {
        q: '長頸鹿的舌頭呈現深藍紫色，這有什麼生理上的保護作用？',
        options: ['防止在進食樹葉時被太陽曬傷', '用來嚇阻獅子', '代表中毒了', '方便在夜晚發光'],
        ans: 0,
        hint: '牠們每天花十幾個小時伸出舌頭吃高處的樹葉。',
        exp: '長頸鹿舌頭富含黑色素而呈深藍紫色，可避免長時間伸出捲食樹葉時被強烈陽光曬傷。'
      }
    ]
  },
  {
    id: 6, name: '斑馬', en: 'Zebra', status: 'unplayed',
    x: -440, z: -310, houseStyle: 'savanna', bodyScale: 1.05,
    bodyColor: '#f5f6fa', subColor: '#192a56', eyeColor: '#222222',
    type: 'zebra', attackStyle: 'kick',
    voice: { baseFreq: 600, endFreq: 350, wave: 'sawtooth', duration: 0.35, pattern: [0, 0.2] },
    questions: [
      {
        q: '斑馬成群奔跑時，身上的黑白條紋對掠食者會產生什麼效果？',
        options: ['干擾視覺判斷，難以鎖定單一個體', '讓獅子睡著', '發出高頻噪音', '反射雷射光'],
        ans: 0,
        hint: '當一群黑白條紋交錯移動時，眼睛會產生視覺錯覺。',
        exp: '群聚時交錯的黑白條紋會模糊個體輪廓與移動速度（眩暈迷彩），使獅子難以瞄準單一目標。'
      },
      {
        q: '科學研究發現，斑馬的黑白條紋還有另一項意想不到的防蟲功能，是什麼？',
        options: ['減少吸血蠅類（如采采蠅）停落叮咬', '會散發殺蟲劑氣味', '電死蚊子', '把蟲子彈飛'],
        ans: 0,
        hint: '偏振光反射會干擾昆蟲降落的視覺導航。',
        exp: '黑白條紋反射的光線偏振模式會擾亂吸血蒼蠅的視覺系統，使其難以精準降落在斑馬皮膚上。'
      },
      {
        q: '斑馬主要以草原上的草本植物為食，牠們的哪一種牙齒特別發達以利磨碎纖維？',
        options: ['臼齒', '犬齒', '毒牙', '沒有牙齒'],
        ans: 0,
        hint: '草食性動物需要像磨盤一樣平坦寬大的牙齒。',
        exp: '草食性哺乳動物具有寬大平坦的臼齒，能反覆研磨富含粗纖維的植物細胞壁。'
      }
    ]
  },
  {
    id: 11, name: '袋鼠', en: 'Kangaroo', status: 'unplayed',
    x: -660, z: 140, houseStyle: 'savanna', bodyScale: 1.12,
    bodyColor: '#cd853f', subColor: '#f5deb3', eyeColor: '#222222',
    type: 'kangaroo', attackStyle: 'box',
    voice: { baseFreq: 240, endFreq: 180, wave: 'triangle', duration: 0.25, pattern: [0, 0.2] },
    questions: [
      {
        q: '袋鼠在繁殖分類上屬於哪一類哺乳動物？',
        options: ['有袋類哺乳動物', '卵生哺乳動物', '胎盤類哺乳動物', '兩生類'],
        ans: 0,
        hint: '幼獸發育未完全就出生，必須爬進媽媽腹部的育兒袋繼續長大。',
        exp: '袋鼠是典型有袋類，幼崽出生時體型極小，會在育兒袋中吸吮乳汁發育數個月。'
      },
      {
        q: '袋鼠在高速跳躍前進時，牠粗壯的尾巴扮演什麼角色？',
        options: ['保持平衡，慢速移動時還能當作「第五條腿」支撐', '像電風扇一樣散熱', '用來拍打地面發電', '沒有任何功能'],
        ans: 0,
        hint: '袋鼠用前腳撐地時，尾巴會頂住地面讓後腳往前擺。',
        exp: '袋鼠尾巴肌肉極發達，跳躍時充當平衡舵，低速行走時則能支撐全身重量。'
      },
      {
        q: '袋鼠主要分布在哪一塊大陸，成為當地的代表性動物？',
        options: ['澳洲（大洋洲）', '南極洲', '歐洲', '南美洲'],
        ans: 0,
        hint: '因為地理隔離，這塊大陸保留了許多獨特的有袋類動物。',
        exp: '澳洲因板塊飄移長期與其他大陸隔離，缺乏大型胎盤類掠食者，使有袋類得以繁盛演化。'
      }
    ]
  },

  // 【北區：極地冰雪館】
  {
    id: 3, name: '企鵝', en: 'Penguin', status: 'unplayed',
    x: -140, z: -790, houseStyle: 'igloo', bodyScale: 0.78,
    bodyColor: '#1e272e', subColor: '#ffffff', eyeColor: '#2f3542',
    type: 'penguin', attackStyle: 'slide',
    voice: { baseFreq: 520, endFreq: 460, wave: 'square', duration: 0.25, pattern: [0, 0.15, 0.3] },
    questions: [
      {
        q: '企鵝雖然不會飛，但在生物分類上屬於哪一綱？',
        options: ['哺乳綱', '兩生綱', '鳥綱', '爬蟲綱'],
        ans: 2,
        hint: '牠們有羽毛、翅膀（特化成鰭狀）且卵生。',
        exp: '企鵝全身覆蓋羽毛、用肺呼吸、卵生且為恆溫動物，是標準的鳥綱動物。'
      },
      {
        q: '企鵝背部黑色、腹部白色的「反蔭蔽」體色有什麼好處？',
        options: ['在海中游泳時躲避天敵與獵物', '比較時尚好看', '防止紫外線曬傷肚皮', '吸引北極熊注意'],
        ans: 0,
        hint: '從水面上往下看是深色海底，從水底下往上看是亮光水面。',
        exp: '從上方看，黑背融入深海；從下方看，白肚融入水面亮光，是極佳的海洋保護色。'
      },
      {
        q: '企鵝能在極地冰冷海水中保持體溫，主要依靠什麼構造？',
        options: ['厚重的皮下脂肪與防水羽毛', '體內會燃燒煤炭', '每天喝熱水', '冬眠半年'],
        ans: 0,
        hint: '油脂層隔熱效果極佳，且羽毛分泌油脂可防水。',
        exp: '企鵝擁有厚實的皮下脂肪層，加上緊密排列並塗有尾脂腺油脂的羽毛，能有效隔絕冰水。'
      }
    ]
  },
  {
    id: 14, name: '北極熊', en: 'Polar Bear', status: 'unplayed',
    x: 240, z: -760, houseStyle: 'igloo', bodyScale: 1.42,
    bodyColor: '#f1f2f6', subColor: '#70a1ff', eyeColor: '#2f3542',
    type: 'polarbear', attackStyle: 'ice_slam',
    voice: { baseFreq: 130, endFreq: 95, wave: 'sawtooth', duration: 0.6, pattern: [0, 0.25] },
    questions: [
      {
        q: '北極熊的毛髮看起來是白色的，但實際上每一根毛髮的真實構造是什麼？',
        options: ['無色透明且中空的管狀構造', '塗了白色油漆', '裡面充滿牛奶', '銀白色的金屬絲'],
        ans: 0,
        hint: '光線在無數中空透明毛髮間散射，看起來就像雪一樣白。',
        exp: '北極熊毛髮透明中空，能將陽光導向黑色的皮膚吸熱，同時因光線全反射與散射而呈現白色。'
      },
      {
        q: '北極熊毛髮底下的「皮膚」其實是什麼顏色的？',
        options: ['黑色（利於吸收太陽輻射熱）', '粉紅色', '純白色', '天藍色'],
        ans: 0,
        hint: '深色物體吸收熱輻射的能力最好。',
        exp: '黑色皮膚能最大化吸收穿透透明毛髮的太陽光熱能，結合厚實脂肪層形成極強保暖系統。'
      },
      {
        q: '全球暖化導致北極海冰融化，對北極熊造成的最大生存危機是什麼？',
        options: ['失去站在海冰上獵捕海豹的平台', '北極熊不會游泳', '海水變太甜不能喝', '太陽變太小顆'],
        ans: 0,
        hint: '北極熊需要等海豹浮出冰洞呼吸時進行獵捕。',
        exp: '雖然北極熊擅長游泳，但牠們必須仰賴海冰作為平台才能有效獵捕海豹，海冰減少會導致飢餓危機。'
      }
    ]
  },

  // 【中央水岸區：河馬與鱷魚濕地】
  {
    id: 7, name: '河馬', en: 'Hippo', status: 'unplayed',
    x: -160, z: -240, houseStyle: 'water', bodyScale: 1.45,
    bodyColor: '#7f8fa6', subColor: '#e84118', eyeColor: '#222222',
    type: 'hippo', attackStyle: 'chomp',
    voice: { baseFreq: 95, endFreq: 80, wave: 'sawtooth', duration: 0.7, pattern: [0, 0.35] },
    questions: [
      {
        q: '河馬皮膚會分泌一種紅色的黏稠液體（俗稱血汗），它的真正功能是什麼？',
        options: ['防曬、保濕與抗菌', '真的在流血', '用來吸引蚊子', '染色偽裝成石頭'],
        ans: 0,
        hint: '河馬沒有汗腺，皮膚在太陽下容易乾裂。',
        exp: '河馬分泌的紅色液體不含血紅素，能吸收紫外線防曬、保持皮膚濕潤並抑制細菌感染。'
      },
      {
        q: '河馬白天大多泡在水裡，這主要與物理學上的哪一個原理有關？',
        options: ['水的浮力可支撐龐大體重並幫助散熱', '水裡有氧氣可以直接呼吸', '重力在水裡會消失', '水壓會讓河馬變小'],
        ans: 0,
        hint: '河馬體重可達 1.5 公噸以上，在陸地上走久了關節負擔很大。',
        exp: '水的浮力能大幅減輕河馬四肢關節承受的重力負擔，同時避免皮膚在烈日下脫水過熱。'
      },
      {
        q: '河馬的眼睛、耳朵和鼻孔都長在頭頂同一平面上，這有什麼好處？',
        options: ['身體潛入水中時仍能呼吸與觀察周遭', '方便倒立走路', '比較容易戴眼鏡', '防止進水睡覺'],
        ans: 0,
        hint: '就像潛水艇的潛望鏡一樣。',
        exp: '感官集中在頭頂讓河馬能將幾乎整個身體藏在水面下避暑，同時保持呼吸與警戒。'
      }
    ]
  },
  {
    id: 8, name: '鱷魚', en: 'Crocodile', status: 'unplayed',
    x: 220, z: -180, houseStyle: 'water', bodyScale: 1.15,
    bodyColor: '#44bd32', subColor: '#2f3640', eyeColor: '#f1c40f',
    type: 'crocodile', attackStyle: 'deathroll',
    voice: { baseFreq: 110, endFreq: 65, wave: 'sawtooth', duration: 0.5, pattern: [0] },
    questions: [
      {
        q: '鱷魚在生物分類上屬於哪一類脊椎動物？',
        options: ['兩生綱', '爬蟲綱', '魚綱', '哺乳綱'],
        ans: 1,
        hint: '體表有角質鱗片與骨板，在陸地上產卵。',
        exp: '鱷魚體表覆蓋乾燥的角質鱗片防止水分散失，用肺呼吸且產羊膜卵，屬於爬蟲綱。'
      },
      {
        q: '鱷魚常常張大嘴巴在岸邊曬太陽，這個行為的主要目的是什麼？',
        options: ['調節體溫散熱（變溫動物特性）', '等鳥飛進來吃', '練習唱歌', '牙齒痛在吹風'],
        ans: 0,
        hint: '鱷魚是外溫（變溫）動物，需要靠環境與行為調節體溫。',
        exp: '鱷魚沒有汗腺，曬太陽吸熱時張開大嘴可透過口腔黏膜蒸發水分，避免腦部過熱。'
      },
      {
        q: '網路常說「鱷魚的眼淚」，在生物學上鱷魚流淚的真正原因是什麼？',
        options: ['排出體內多餘鹽分與潤滑眼睛', '吃掉獵物覺得很內疚', '眼睛進沙子哭泣', '溝通求偶訊號'],
        ans: 0,
        hint: '這與體內水分與無機鹽的恆定（滲透壓調節）有關。',
        exp: '鱷魚眼眶旁的鹽腺與淚腺會分泌液體，幫助排出體內多餘鹽分並清潔濕潤眼球。'
      }
    ]
  },

  // 【南側竹林區：熊貓與猴子樂園】
  {
    id: 10, name: '熊貓', en: 'Panda', status: 'unplayed',
    x: -330, z: 210, houseStyle: 'bamboo', bodyScale: 1.18,
    bodyColor: '#ffffff', subColor: '#1e272e', eyeColor: '#1e272e',
    type: 'panda', attackStyle: 'roll',
    voice: { baseFreq: 380, endFreq: 440, wave: 'triangle', duration: 0.3, pattern: [0, 0.22] },
    questions: [
      {
        q: '大熊貓雖然幾乎只吃竹子，但在分類學上牠屬於哪一個目？',
        options: ['食肉目', '偶蹄目', '齧齒目', '靈長目'],
        ans: 0,
        hint: '牠的祖先是吃肉的，消化道依然保留肉食動物較短的特徵。',
        exp: '大熊貓屬於食肉目熊科，因演化適應改以竹子為主食，但腸道仍較短，因此每天需進食大量竹子。'
      },
      {
        q: '大熊貓前掌除了五根手指外，還多了一個「偽拇指」，它是什麼構造演化來的？',
        options: ['腕骨（種子骨）特化而成', '第六根真手指', '指甲變長', '毛髮結塊'],
        ans: 0,
        hint: '這個構造讓熊貓能像人類用拇指一樣握住竹竿。',
        exp: '熊貓的「偽拇指」其實是手腕的橈側種子骨擴大而成，能與其他五指對握穩穩抓住竹子。'
      },
      {
        q: '大熊貓黑眼圈的主要功能之一是什麼？',
        options: ['減少陽光與雪地反射的眩光，並辨識彼此', '熬夜看書造成的', '吸收藍光', '嚇跑老鷹'],
        ans: 0,
        hint: '運動員有時也會在眼睛下方塗黑膏。',
        exp: '黑色毛髮能吸收多餘光線減少眩光，同時獨特的臉部斑紋也有助於熊貓個體間互相辨識。'
      }
    ]
  },
  {
    id: 9, name: '猴子', en: 'Monkey', status: 'unplayed',
    x: 340, z: 230, houseStyle: 'bamboo', bodyScale: 0.78,
    bodyColor: '#a0522d', subColor: '#f5cba7', eyeColor: '#222222',
    type: 'monkey', attackStyle: 'throw',
    voice: { baseFreq: 750, endFreq: 1050, wave: 'sine', duration: 0.16, pattern: [0, 0.12, 0.24, 0.36] },
    questions: [
      {
        q: '許多樹棲猴子擁有長長的尾巴，在樹林間跳躍時尾巴最主要的功能是什麼？',
        options: ['維持身體平衡，部分種類還能捲握樹枝', '當作螺旋槳飛行', '用來拍打蚊子', '儲存香蕉'],
        ans: 0,
        hint: '走鋼索的人拿長竿子也是為了同樣的物理目的。',
        exp: '長尾巴能調整身體重心維持平衡，部分新世界猴甚至演化出可抓握樹枝的「捲尾」。'
      },
      {
        q: '靈長類動物（如猴子與人類）的雙眼都長在臉部正前方，這帶來什麼視覺優勢？',
        options: ['具備立體視覺，能精準判斷距離遠近', '可以看到背後', '在全黑環境看清顏色', '視野有 360 度'],
        ans: 0,
        hint: '兩眼視野重疊產生視差，在樹枝間跳躍時不會踩空。',
        exp: '雙眼朝前使左右眼視野高度重疊，大腦能計算立體深度與距離，對樹棲跳躍至關重要。'
      },
      {
        q: '猴子群體之間常互相「理毛」，除了清潔寄生蟲外，還有什麼社會意義？',
        options: ['建立社交關係與減輕壓力', '比賽誰拔毛比較快', '尋找藏起來的零食', '練習理髮技術'],
        ans: 0,
        hint: '這是一種溫和的社群互動行為。',
        exp: '互相理毛能促進腦內啡分泌、降低焦慮並鞏固猴群成員間的聯盟與階級關係。'
      }
    ]
  },

  // 【東區：迷霧森林樹屋區】
  {
    id: 1, name: '老虎', en: 'Tiger', status: 'unplayed',
    x: 680, z: -640, houseStyle: 'forest', bodyScale: 1.2,
    bodyColor: '#f27d16', subColor: '#1a1a1a', eyeColor: '#f1c40f',
    type: 'tiger', attackStyle: 'slash',
    voice: { baseFreq: 160, endFreq: 90, wave: 'sawtooth', duration: 0.45, pattern: [0, 0.18, 0.36] },
    questions: [
      {
        q: '老虎身上的黑色條紋有什麼作用？',
        options: ['在草叢與樹影中形成保護色', '吸收太陽能發電', '用來計算年齡', '嚇跑所有植物'],
        ans: 0,
        hint: '這與生物適應環境的「偽裝」機制有關。',
        exp: '老虎的條紋在陽光穿透樹林的陰影中能完美融入環境（保護色），利於潛伏獵捕。'
      },
      {
        q: '下列哪一種動物是現存體型最大的貓科動物？',
        options: ['獵豹', '花豹', '東北虎（西伯利亞虎）', '山貓'],
        ans: 2,
        hint: '牠生活在寒冷的北方，體重可達 300 公斤以上。',
        exp: '東北虎是現存體型最大的貓科動物，厚實的皮毛與脂肪讓牠能抵禦嚴寒。'
      },
      {
        q: '老虎的舌頭表面布滿倒鉤狀的乳突，主要用途是什麼？',
        options: ['品嚐甜味', '刮除骨頭上的殘肉與理毛', '發出超音波', '分泌毒液'],
        ans: 1,
        hint: '像砂紙一樣粗糙的舌頭很適合清理食物。',
        exp: '貓科動物舌頭上的角質化倒鉤能將獵物骨頭上的肉刮乾淨，也能當作梳子整理毛髮。'
      }
    ]
  },
  {
    id: 4, name: '鸚鵡', en: 'Parrot', status: 'unplayed',
    x: 860, z: -340, houseStyle: 'forest', bodyScale: 0.65,
    bodyColor: '#2ed573', subColor: '#ff4757', eyeColor: '#222222',
    type: 'parrot', attackStyle: 'dive',
    voice: { baseFreq: 880, endFreq: 1150, wave: 'triangle', duration: 0.2, pattern: [0, 0.14, 0.28] },
    questions: [
      {
        q: '鸚鵡能夠模仿人類說話，是因為牠們具備哪一種發聲器官？',
        options: ['聲帶', '鳴管', '氣囊', '腮裂'],
        ans: 1,
        hint: '鳥類特有的發聲構造，位於氣管分岔處。',
        exp: '鳥類沒有聲帶，而是依靠氣管與支氣管交界處的「鳴管」振動空氣，配合靈活舌頭模仿聲音。'
      },
      {
        q: '鸚鵡的腳趾排列方式為「兩趾向前、兩趾向後」，這種構造最適合什麼？',
        options: ['在沙漠快速奔跑', '在水中划水', '牢固抓握樹枝與食物', '挖掘地洞'],
        ans: 2,
        hint: '想像像鉗子一樣前後夾住樹枝的樣子。',
        exp: '對趾足（兩前兩後）讓鸚鵡能穩固抓住樹枝攀爬，甚至能用單腳抓起堅果送入口中。'
      },
      {
        q: '鳥類為了適應飛行，骨骼有什麼特殊的演化特徵？',
        options: ['實心且非常沉重', '中空充氣以減輕體重', '完全由軟骨組成', '沒有脊椎骨'],
        ans: 1,
        hint: '要飛上天空，身體必須盡可能輕盈又堅固。',
        exp: '鳥類骨骼中空且內部有蜂窩狀支架，既能大幅減輕飛行重量，又能保持結構強度。'
      }
    ]
  },
  {
    id: 12, name: '狐狸', en: 'Fox', status: 'unplayed',
    x: 560, z: -60, houseStyle: 'forest', bodyScale: 0.82,
    bodyColor: '#e67e22', subColor: '#ffffff', eyeColor: '#d35400',
    type: 'fox', attackStyle: 'dash',
    voice: { baseFreq: 680, endFreq: 920, wave: 'sine', duration: 0.22, pattern: [0, 0.16] },
    questions: [
      {
        q: '生活在高緯度寒帶的北極狐，與生活在沙漠的耳廓狐相比，耳朵大小有何差異？',
        options: ['北極狐耳朵小（減少散熱），耳廓狐耳朵大（增加散熱）', '北極狐耳朵比較大', '兩者耳朵一樣大', '耳廓狐沒有耳朵'],
        ans: 0,
        hint: '這符合生物學的「艾倫法則」（體表面積與散熱的關係）。',
        exp: '寒帶動物四肢與耳朵較短小以減少體熱散失；熱帶沙漠動物耳朵大則能加速散熱。'
      },
      {
        q: '赤狐在雪地捕獵時，常利用地球的哪一種物理場來精準定位雪層下的老鼠？',
        options: ['地球磁場（結合聽覺）', '地熱發電', '重力波', '紫外線反射'],
        ans: 0,
        hint: '指南針也是利用這股無形的力量指示方向。',
        exp: '研究發現赤狐能感知地球磁場，當牠朝向東北方跳躍撲擊雪下獵物時，成功率高達七成以上。'
      },
      {
        q: '狐狸蓬鬆的大尾巴在冬天睡覺時有什麼實用功能？',
        options: ['蓋在鼻子上當作保暖圍巾', '當作枕頭墊高腳', '掃開周圍積雪', '發出警報聲'],
        ans: 0,
        hint: '狐狸會把身體捲成一團，用尾巴包住口鼻。',
        exp: '蓬鬆厚實的尾巴能留住暖空氣，寒冷時狐狸會將尾巴捲在臉部周圍防止呼吸冷空氣失溫。'
      }
    ]
  },
  {
    id: 13, name: '狼', en: 'Wolf', status: 'unplayed',
    x: 780, z: 180, houseStyle: 'forest', bodyScale: 1.0,
    bodyColor: '#636e72', subColor: '#dfe6e9', eyeColor: '#f1c40f',
    type: 'wolf', attackStyle: 'howl_bite',
    voice: { baseFreq: 310, endFreq: 490, wave: 'sine', duration: 0.85, pattern: [0] },
    questions: [
      {
        q: '狼群在夜晚仰天長嚎的主要科學原因是什麼？',
        options: ['遠距離與同伴聯繫、集結並宣示領地', '因為看到月亮會變身', '肚子餓在哭泣', '練習肺活量'],
        ans: 0,
        hint: '低頻聲波在森林與曠野中可以傳播好幾公里遠。',
        exp: '狼嚎聲頻率低且穿透力強，能傳遞數公里，用來召集分散的狼群成員並警告外來狼群。'
      },
      {
        q: '家犬（狗狗）是由哪一種野生動物經過人類長期馴化而來的？',
        options: ['灰狼', '狐狸', '鬣狗', '獅子'],
        ans: 0,
        hint: '兩者在基因上高度相似，屬於同種不同亞種。',
        exp: '基因學研究證實，所有現代家犬都是由數萬年前的古代灰狼逐步馴化演化而來。'
      },
      {
        q: '狼在追捕大型獵物時常採用「團隊合作接力」戰術，這展現了生物的什麼行為？',
        options: ['社會性合作行為', '趨光行為', '向地性', '無性生殖'],
        ans: 0,
        hint: '群體中個體分工合作以提高生存與捕食成功率。',
        exp: '狼是高度社會化的群居動物，透過分工包抄與輪流追擊，能捕獲比單隻狼大許多的獵物。'
      }
    ]
  }
];

// --- 戰鬥與問答狀態變數 ---
let currentAnimal = null;
let battlePhase = 'CHARGE';
let chargeProgress = 0;
let currentQuestionIdx = 0;
let animalHP = 3;
let animalHurtTimer = 0;
let animalAttackTimer = 0;
let hintUsedInBattle = false;
let eliminatedOptionIdx = -1;
let hintTextVisible = false;
let questionAnswered = false;

// --- 撫摸互動狀態變數 ---
let petHearts = [];
let petBounceTimer = 0;
let petWalkInProgress = 0;
let petCount = 0;

// --- 動態紋理快取 ---
let signTextures = {};
let caveSignTexture = null;
let cachedFaceTex = null;
let cachedFaceScars = -1;

// ============================================================================
// p5.js 核心生命週期：setup()
// ============================================================================
function setup() {
  canvas = createCanvas(windowWidth, windowHeight, WEBGL);
  canvas.style('display', 'block');
  canvas.style('position', 'fixed');
  canvas.style('top', '0');
  canvas.style('left', '0');
  canvas.style('z-index', '1');

  injectGameStylesAndUI();
  generateAllSignTextures();
  buildWorldObstacles();
  bindUIEvents();
  updateHUD();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// ============================================================================
// 建立碰撞障礙物
// ============================================================================
function buildWorldObstacles() {
  worldObstacles = [];

  ANIMALS_DATA.forEach((animal) => {
    worldObstacles.push({
      x: animal.x,
      z: animal.z,
      halfW: 58,
      halfD: 48
    });
  });

  // 山洞左右岩壁碰撞箱（中間通道 X: -72 ~ +72 可自由通行）
  worldObstacles.push({ x: -532, z: 580, halfW: 455, halfD: 80 });
  worldObstacles.push({ x: 532, z: 580, halfW: 455, halfD: 80 });

  const allTrees = getForestAndParkTrees();
  allTrees.forEach((t) => {
    worldObstacles.push({
      x: t.x,
      z: t.z,
      halfW: 15,
      halfD: 15
    });
  });
}

function getForestAndParkTrees() {
  return [
    { x: -135, z: 960 }, { x: 145, z: 940 }, { x: -260, z: 890 }, { x: 265, z: 900 },
    { x: -95, z: 830 }, { x: 115, z: 810 }, { x: -310, z: 770 }, { x: 300, z: 760 },
    { x: -165, z: 710 }, { x: 170, z: 705 }, { x: -390, z: 910 }, { x: 380, z: 900 },
    { x: -620, z: -440 }, { x: -340, z: -560 }, { x: 40, z: -520 }, { x: 430, z: -580 },
    { x: -610, z: -70 }, { x: -10, z: -40 }, { x: 430, z: -330 }, { x: 640, z: -380 },
    { x: -510, z: 360 }, { x: -150, z: 380 }, { x: 180, z: 390 }, { x: 560, z: 360 }
  ];
}

// ============================================================================
// p5.js 主繪圖迴圈：draw()
// ============================================================================
function draw() {
  if (gameState === 'GAMEOVER') {
    background(45, 20, 25);
  } else if (gameState === 'VICTORY') {
    background(255, 223, 128);
  } else {
    background(135, 206, 235);
  }

  ambientLight(165, 165, 170);
  directionalLight(255, 252, 240, 0.35, 0.75, -0.5);

  ensurePlayerFaceTexture();

  if (gameState === 'START') {
    renderStartBackground3D();
  } else if (gameState === 'CREATE') {
    renderCharacterPreview3D();
  } else if (gameState === 'ZOO') {
    updateZooMovement();
    renderZooWorld3D();
  } else if (gameState === 'BATTLE' || gameState === 'PET') {
    renderBattleArena3D();
  } else if (gameState === 'GAMEOVER') {
    renderGameOver3D();
  } else if (gameState === 'VICTORY') {
    renderVictory3D();
  }
}

// ============================================================================
// Web Audio API 音效系統
// ============================================================================
function initAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = isMuted ? 0 : volumeLevel;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function updateMasterVolume() {
  if (masterGain && audioCtx) {
    masterGain.gain.setValueAtTime(isMuted ? 0 : volumeLevel, audioCtx.currentTime);
  }
}

function playClickSound() {
  initAudio();
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
  gain.gain.setValueAtTime(0.25, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.09);
}

function playAttackHitSound() {
  initAudio();
  const now = audioCtx.currentTime;
  const osc1 = audioCtx.createOscillator();
  const gain1 = audioCtx.createGain();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(220, now);
  osc1.frequency.exponentialRampToValueAtTime(55, now + 0.22);
  gain1.gain.setValueAtTime(0.5, now);
  gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
  osc1.connect(gain1);
  gain1.connect(masterGain);
  osc1.start(now);
  osc1.stop(now + 0.23);

  [523.25, 659.25, 783.99].forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.06);
    g.gain.setValueAtTime(0.2, now + idx * 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.25);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now + idx * 0.06);
    osc.stop(now + idx * 0.06 + 0.25);
  });
}

function playPlayerHurtSound() {
  initAudio();
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(240, now);
  osc.frequency.linearRampToValueAtTime(95, now + 0.35);
  gain.gain.setValueAtTime(0.45, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.36);
}

function playDeathSound() {
  initAudio();
  const now = audioCtx.currentTime;
  const notes = [392.0, 349.23, 311.13, 261.63, 196.0];
  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    const startTime = now + i * 0.22;
    osc.frequency.setValueAtTime(freq, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.92, startTime + 0.2);
    gain.gain.setValueAtTime(0.3, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.26);
  });
}

function playVictorySound() {
  initAudio();
  const now = audioCtx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    const t = now + i * 0.14;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.46);
  });
}

function playAnimalVoice(animal, isGentle = false) {
  if (!animal || !animal.voice) return;
  initAudio();
  const now = audioCtx.currentTime;
  const v = animal.voice;
  const pitchShift = isGentle ? 1.18 : 1.0;
  const waveType = isGentle ? (v.wave === 'sawtooth' ? 'triangle' : 'sine') : v.wave;

  v.pattern.forEach((offset) => {
    const t = now + offset;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = waveType;
    osc.frequency.setValueAtTime(v.baseFreq * pitchShift, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, v.endFreq * pitchShift), t + v.duration);

    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(isGentle ? 0.28 : 0.38, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + v.duration);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + v.duration + 0.02);
  });
}

// ============================================================================
// 動態貼圖產生器
// ============================================================================
function generateAllSignTextures() {
  ANIMALS_DATA.forEach((animal) => {
    let pg = createGraphics(256, 96);
    pg.background(255, 248, 225);
    pg.stroke(101, 67, 33);
    pg.strokeWeight(10);
    pg.noFill();
    pg.rect(5, 5, 246, 86, 12);
    pg.noStroke();
    pg.fill(45, 30, 15);
    pg.textAlign(CENTER, CENTER);
    pg.textStyle(BOLD);
    pg.textSize(40);
    pg.text(animal.name + '區', 128, 48);
    signTextures[animal.id] = pg;
  });

  caveSignTexture = createGraphics(360, 96);
  caveSignTexture.background(93, 64, 55);
  caveSignTexture.stroke(255, 215, 0);
  caveSignTexture.strokeWeight(8);
  caveSignTexture.noFill();
  caveSignTexture.rect(6, 6, 348, 84, 14);
  caveSignTexture.noStroke();
  caveSignTexture.fill(255, 248, 220);
  caveSignTexture.textAlign(CENTER, CENTER);
  caveSignTexture.textStyle(BOLD);
  caveSignTexture.textSize(36);
  caveSignTexture.text('⛰️ 奇幻動物園入口', 180, 48);
}

// 繪製玩家臉部貼圖（雙眼、腮紅、微笑嚴格左右對稱於中心 x = 128）
function ensurePlayerFaceTexture() {
  if (cachedFaceTex && cachedFaceScars === playerState.scars) return;
  cachedFaceScars = playerState.scars;

  let pg = createGraphics(256, 256);
  pg.background(255, 224, 189);

  pg.fill(28, 28, 38);
  pg.noStroke();
  pg.ellipse(104, 124, 16, 20);
  pg.ellipse(152, 124, 16, 20);

  pg.fill(255);
  pg.ellipse(101, 119, 6, 6);
  pg.ellipse(149, 119, 6, 6);

  pg.fill(255, 130, 140, 145);
  pg.ellipse(88, 139, 15, 9);
  pg.ellipse(168, 139, 15, 9);

  pg.noFill();
  pg.stroke(185, 70, 70);
  pg.strokeWeight(4);
  if (playerState.scars < 3) {
    pg.arc(128, 142, 26, 16, 0.15, PI - 0.15);
  } else {
    pg.line(115, 147, 141, 147);
  }

  const scarCoords = [
    { x: 86, y: 126, angle: -0.35 },
    { x: 170, y: 126, angle: 0.35 },
    { x: 128, y: 98, angle: 0.15 },
    { x: 96, y: 105, angle: -0.45 },
    { x: 160, y: 105, angle: 0.45 }
  ];

  for (let i = 0; i < Math.min(playerState.scars, 5); i++) {
    let sc = scarCoords[i];
    pg.push();
    pg.translate(sc.x, sc.y);
    pg.rotate(sc.angle);
    pg.stroke(205, 20, 20);
    pg.strokeWeight(4);
    pg.line(-10, 0, 10, 0);
    pg.strokeWeight(2.5);
    pg.line(-5, -4, -5, 4);
    pg.line(0, -4.5, 0, 4.5);
    pg.line(5, -4, 5, 4);
    pg.pop();
  }

  cachedFaceTex = pg;
}

// ============================================================================
// 3D 玩家火柴人模型繪製
// - 頭部臉部貼圖 rotateY(PI)（整張臉往右轉 90 度，與身體、鞋尖同方向）
// ============================================================================
function drawPlayerStickman(x, y, z, angle, walkCycle, isMoving, scaleFactor = 1.0) {
  push();
  translate(x, y, z);
  rotateY(angle);
  scale(scaleFactor);

  if (playerState.hurtTimer > 0) {
    translate(0, 0, sin(playerState.hurtTimer * 40) * 8);
  }
  if (playerState.attackTimer > 0) {
    translate(0, -sin(playerState.attackTimer * PI) * 18, sin(playerState.attackTimer * PI) * 35);
  }

  let swing = isMoving ? sin(walkCycle) * 0.65 : sin(frameCount * 0.05) * 0.04;
  let bobY = isMoving ? abs(cos(walkCycle)) * -4 : 0;

  translate(0, bobY, 0);
  noStroke();

  // --- 1. 頭部與正臉貼圖（rotateY(PI) 讓整張臉往右轉 90 度，與身體/鞋尖同向） ---
  push();
  translate(0, -78, 0);
  push();
  rotateY(PI);
  texture(cachedFaceTex);
  sphere(17);
  pop();

  // --- 2. 髮型（貼合後腦勺與背後，圓潤過渡） ---
  fill(playerConfig.hairColor);
  push();
  translate(0, -2.5, -5.8);
  sphere(16.0);
  pop();
  push();
  translate(0, -8.5, -1.5);
  scale(1.0, 0.68, 1.0);
  sphere(15.8);
  pop();

  if (playerConfig.hairLength === 'short') {
    push();
    translate(0, 1, -11.5);
    box(23, 15, 8);
    pop();
  } else if (playerConfig.hairLength === 'medium') {
    push();
    translate(0, 10, -12.5);
    box(24, 27, 7.5);
    pop();
  } else if (playerConfig.hairLength === 'long') {
    push();
    translate(0, 16, -13.2);
    box(23, 40, 7);
    pop();

    if (playerConfig.hairStyle === 'bun') {
      push();
      translate(0, -14.5, -12.5);
      fill('#ff6b81');
      torus(4.8, 1.3);
      fill(playerConfig.hairColor);
      translate(0, -3.5, -3.5);
      sphere(8.0);
      pop();
    } else if (playerConfig.hairStyle === 'braid') {
      for (let side of [-1, 1]) {
        for (let b = 0; b < 5; b++) {
          push();
          translate(side * 14.5, 6 + b * 7, -6.5);
          sphere(3.8 - b * 0.25);
          pop();
        }
      }
    } else if (playerConfig.hairStyle === 'ponytail') {
      push();
      translate(0, -4, -15.5);
      fill('#ff6b81');
      push();
      rotateX(0.3);
      torus(5.0, 1.4);
      pop();

      fill(playerConfig.hairColor);
      rotateZ(swing * 0.25);

      push();
      translate(0, -3, -5.5);
      rotateX(-0.95);
      cylinder(5.0, 12);
      pop();

      push();
      translate(0, -6, -12);
      rotateX(-0.25);
      cylinder(5.4, 12);
      pop();

      push();
      translate(0, 1, -15.5);
      rotateX(0.32);
      cylinder(5.0, 14);
      pop();

      push();
      translate(0, 11, -17.5);
      rotateX(0.15);
      cylinder(4.0, 12);
      translate(0, 6, 0);
      sphere(4.0);
      pop();
      pop();
    }
  }
  pop();

  // --- 3. 身體與服裝 ---
  push();
  translate(0, -45, 0);
  if (playerConfig.gender === 'female') {
    fill('#ff7675');
    cylinder(9.2, 23);
    if (playerConfig.outfit === 'skirt') {
      translate(0, 12.5, 0);
      fill('#e84393');
      cylinder(9.8, 3);
      translate(0, 4.5, 0);
      fill('#fd79a8');
      cylinder(12.2, 9);
      for (let p = 0; p < 10; p++) {
        push();
        rotateY((TWO_PI / 10) * p);
        translate(0, 0.5, 12);
        rotateX(-0.16);
        fill(p % 2 === 0 ? '#fd79a8' : '#f8a5c2');
        box(4.4, 9.5, 2.2);
        pop();
      }
    } else {
      translate(0, 13, 0);
      fill('#2980b9');
      cylinder(9.6, 7);
    }
  } else {
    fill('#0984e3');
    cylinder(10, 24);
    translate(0, 13.5, 0);
    fill('#2d3436');
    cylinder(10.2, 7);
  }
  pop();

  // --- 4. 左右手臂 ---
  for (let side of [-1, 1]) {
    push();
    translate(side * 14, -54, 0);
    if (playerState.attackTimer > 0 && side === 1) {
      rotateX(-2.2);
    } else {
      rotateX(side * swing);
    }
    translate(0, 13, 0);
    fill(255, 224, 189);
    cylinder(3.2, 25);

    if ((side === -1 && playerState.scars >= 2) || (side === 1 && playerState.scars >= 4)) {
      push();
      translate(side * 2.5, 2, 1.5);
      rotateZ(0.5);
      fill(200, 20, 20);
      box(2.5, 9, 2.5);
      pop();
    }

    translate(0, 13.5, 0);
    sphere(4.5);
    pop();
  }

  // --- 5. 雙腿與白色運動鞋（鞋頭朝 +Z，完整踩在 Y = 0 地面） ---
  const wearLongPants = playerConfig.gender === 'male' || playerConfig.outfit === 'pants';
  for (let side of [-1, 1]) {
    push();
    translate(side * 6.2, -28, 0);
    rotateX(-side * swing);
    translate(0, 11.5, 0);
    if (wearLongPants) {
      fill(playerConfig.gender === 'male' ? '#2d3436' : '#2980b9');
      cylinder(4.2, 22);
    } else {
      fill(255, 224, 189);
      cylinder(3.5, 22);
    }
    translate(0, 12.5, 3.2);
    fill('#ffffff');
    box(7.8, 5.5, 13);
    push();
    translate(0, 0.2, 5.2);
    fill('#74b9ff');
    box(7.4, 4.5, 3.5);
    pop();
    push();
    translate(0, 2.8, 0);
    fill('#2d3436');
    box(8.0, 1.6, 13.4);
    pop();
    pop();
  }

  pop();
}

// ============================================================================
// 15 種 3D 動物建模與專屬動畫渲染器
// ============================================================================
function drawAnimal3D(animal, x, y, z, extraScale = 1.0) {
  push();
  translate(x, y, z);
  scale((animal.bodyScale || 1.0) * extraScale);

  if (animalHurtTimer > 0) {
    translate(sin(animalHurtTimer * 55) * 10, -abs(sin(animalHurtTimer * 25)) * 8, -12);
  }

  if (petBounceTimer > 0) {
    let bounce = abs(sin(petBounceTimer * 18)) * 12;
    let wiggle = sin(petBounceTimer * 22) * 0.22;
    translate(0, -bounce, 0);
    rotateZ(wiggle);
    rotateY(sin(petBounceTimer * 14) * 0.28);
  }

  if (animalAttackTimer > 0) {
    let t = sin(animalAttackTimer * PI);
    if (animal.attackStyle === 'pounce' || animal.attackStyle === 'dive') {
      translate(0, -t * 42, t * 85);
      rotateX(t * 0.45);
    } else if (animal.attackStyle === 'slash' || animal.attackStyle === 'box') {
      translate(0, -t * 15, t * 70);
      rotateY(sin(animalAttackTimer * 30) * 0.55);
    } else if (animal.attackStyle === 'stomp' || animal.attackStyle === 'ice_slam') {
      translate(0, -t * 45, t * 60);
      rotateX(-t * 0.28);
    } else if (animal.attackStyle === 'slide' || animal.attackStyle === 'roll' || animal.attackStyle === 'dash') {
      translate(0, 0, t * 95);
      if (animal.attackStyle === 'roll') rotateX(animalAttackTimer * TWO_PI * 2);
    } else if (animal.attackStyle === 'headbutt' || animal.attackStyle === 'chomp' || animal.attackStyle === 'howl_bite') {
      translate(0, t * 10, t * 80);
      rotateX(t * 0.6);
    } else if (animal.attackStyle === 'kick') {
      rotateY(t * PI);
      translate(0, -t * 18, -t * 75);
    } else if (animal.attackStyle === 'deathroll') {
      translate(0, -t * 10, t * 90);
      rotateZ(animalAttackTimer * TWO_PI * 2);
    } else if (animal.attackStyle === 'throw') {
      translate(0, -t * 32, t * 48);
    }
  }

  noStroke();
  let mainC = animalHurtTimer > 0 ? color(255, 110, 110) : color(animal.bodyColor);
  let subC = color(animal.subColor);

  switch (animal.type) {
    case 'lion':
      translate(0, -28, 0);
      fill(mainC);
      box(30, 25, 50);
      push(); translate(0, 2, 20); sphere(16); pop();
      for (let lx of [-10, 10]) for (let lz of [-18, 18]) {
        push(); translate(lx, 18, lz); cylinder(4.5, 22); translate(0, 11, 2); sphere(5.5); pop();
      }
      push();
      translate(0, -12, 28);
      fill(subC); sphere(22);
      push(); translate(0, 2, 6); sphere(19); pop();
      translate(0, 2, 12);
      fill(mainC); sphere(14.5);
      push(); translate(0, 4, 11); fill('#f5d6a7'); box(11, 8, 9); pop();
      fill(mainC);
      push(); translate(-11, -11, -2); sphere(4.5); pop();
      push(); translate(11, -11, -2); sphere(4.5); pop();
      drawAnimalEyesAndNose(animal.eyeColor, 12, 16);
      pop();
      push(); translate(0, -4, -28); rotateX(-0.7); cylinder(2.2, 28); translate(0, -14, 0); fill(subC); sphere(5.5); pop();
      break;

    case 'tiger':
      translate(0, -27, 0);
      fill(mainC);
      box(30, 24, 54);
      fill(subC);
      for (let sz of [-18, -8, 2, 12, 20]) {
        push(); translate(0, -2, sz); box(31.5, 22, 3.2); pop();
      }
      push(); translate(0, 10, 0); fill('#fff5e6'); box(22, 5, 46); pop();
      for (let lx of [-10, 10]) for (let lz of [-18, 18]) {
        push(); fill(mainC); translate(lx, 17, lz); cylinder(4.8, 21); translate(0, 10, 2); sphere(5.5); pop();
      }
      push();
      translate(0, -11, 30);
      fill(mainC); sphere(16);
      push(); translate(0, 4, 11); fill('#ffffff'); box(13, 9, 10); pop();
      fill(subC);
      push(); translate(0, -7, 14); box(9, 2, 2); translate(0, 3, 0); box(7, 2, 2); pop();
      fill(mainC);
      push(); translate(-11, -12, 0); sphere(5); pop();
      push(); translate(11, -12, 0); sphere(5); pop();
      drawAnimalEyesAndNose(animal.eyeColor, 13, 16);
      pop();
      push(); translate(0, -3, -29); rotateX(-0.65); fill(mainC); cylinder(2.5, 34); pop();
      break;

    case 'elephant':
      translate(0, -36, 0);
      fill(mainC);
      push(); scale(1.15, 1.05, 1.45); sphere(24); pop();
      for (let lx of [-14, 14]) {
        for (let lz of [-18, 16]) {
          push();
          translate(lx, 22, lz);
          fill(mainC);
          cylinder(7.2, 28);
          fill('#dfe6e9');
          translate(0, 13, 6);
          box(10, 3.5, 4);
          pop();
        }
      }
      push();
      translate(0, 2, -34);
      rotateX(-0.4);
      fill(mainC);
      cylinder(1.8, 22);
      translate(0, -11, 0);
      fill('#2d3436');
      sphere(3.5);
      pop();

      push();
      translate(0, -8, 30);
      fill(mainC);
      sphere(18);

      for (let side of [-1, 1]) {
        push();
        translate(side * 22, -2, -3);
        rotateY(side * 0.35);
        fill(mainC);
        box(18, 28, 3.5);
        translate(side * 1, 0, 2);
        fill('#b2bec3');
        box(13, 21, 1.5);
        pop();
      }

      push();
      translate(0, 4, 16);
      rotateX(0.55);
      fill(mainC);
      cylinder(5.5, 18);
      translate(0, 12, 2);
      rotateX(-0.35);
      cylinder(4.5, 18);
      translate(0, 11, 3);
      rotateX(-0.55);
      cylinder(3.6, 12);
      pop();

      fill('#ffffff');
      for (let side of [-1, 1]) {
        push();
        translate(side * 9.5, 10, 14);
        rotateX(1.1);
        rotateZ(side * -0.2);
        cone(3.2, 22);
        pop();
      }

      for (let side of [-1, 1]) {
        push();
        translate(side * 11, -5, 13);
        fill('#ffffff');
        sphere(3.2);
        fill('#1e272e');
        translate(0, 0, 1.8);
        sphere(2.0);
        pop();
      }
      pop();
      break;

    case 'penguin':
      translate(0, -24, 0);
      fill(mainC);
      push(); scale(1.0, 1.35, 0.9); sphere(18); pop();
      push(); translate(0, 2, 5); fill(subC); sphere(14.5); pop();
      for (let sx of [-17, 17]) {
        push(); translate(sx, 0, 0); rotateZ(sx > 0 ? -0.3 : 0.3); fill(mainC); box(3.5, 22, 10); pop();
      }
      fill('#ff9f1a');
      push(); translate(-7, 18, 6); box(8, 3, 12); pop();
      push(); translate(7, 18, 6); box(8, 3, 12); pop();
      push();
      translate(0, -19, 1);
      fill(mainC); sphere(12.5);
      translate(0, 1, 12); rotateX(HALF_PI); fill('#ff9f1a'); cone(4.5, 11);
      pop();
      fill('#ffffff');
      push(); translate(-5.5, -21, 11); sphere(2.5); fill('#111'); translate(0, 0, 1.5); sphere(1.4); pop();
      push(); translate(5.5, -21, 11); sphere(2.5); fill('#111'); translate(0, 0, 1.5); sphere(1.4); pop();
      break;

    case 'parrot':
      translate(0, -30, 0);
      fill(mainC);
      sphere(14);
      push(); translate(0, 2, 5); fill(subC); sphere(11.5); pop();
      for (let sx of [-15, 15]) {
        push(); translate(sx, -2, -2); rotateZ(sx > 0 ? -0.35 : 0.35); fill('#1e90ff'); box(15, 3.5, 20); pop();
      }
      push(); translate(0, 10, -14); rotateX(0.6); fill('#ff4757'); box(8, 24, 3); pop();
      push();
      translate(0, -16, 4);
      fill(mainC); sphere(10);
      translate(0, 1, 10); rotateX(HALF_PI + 0.25); fill('#ffa502'); cone(4, 9);
      pop();
      fill('#ffffff');
      push(); translate(-5, -18, 11); sphere(2.5); fill('#111'); translate(0, 0, 1.4); sphere(1.4); pop();
      push(); translate(5, -18, 11); sphere(2.5); fill('#111'); translate(0, 0, 1.4); sphere(1.4); pop();
      break;

    case 'giraffe':
      translate(0, -34, 0);
      fill(mainC);
      box(24, 24, 42);
      for (let lx of [-8, 8]) for (let lz of [-15, 15]) {
        push(); translate(lx, 24, lz); cylinder(3.5, 34); pop();
      }
      push();
      translate(0, -34, 16);
      rotateX(0.16);
      cylinder(6.2, 60);
      fill(subC);
      for (let sy = -22; sy <= 16; sy += 11) {
        push(); translate(4.5, sy, 1); sphere(3.2); pop();
        push(); translate(-4.5, sy + 4, -1); sphere(3.0); pop();
      }
      translate(0, -33, 5);
      fill(mainC); box(12, 11, 20);
      fill(subC);
      push(); translate(-3.8, -8.5, -3); cylinder(1.4, 8); sphere(2.2); pop();
      push(); translate(3.8, -8.5, -3); cylinder(1.4, 8); sphere(2.2); pop();
      drawAnimalEyesAndNose(animal.eyeColor, 9, 10);
      pop();
      break;

    case 'zebra':
      translate(0, -28, 0);
      fill(mainC);
      box(24, 23, 46);
      fill(subC);
      for (let sz = -18; sz <= 18; sz += 7) {
        push(); translate(0, 0, sz); box(25.2, 24, 2.8); pop();
      }
      for (let lx of [-8, 8]) for (let lz of [-16, 16]) {
        push(); fill(mainC); translate(lx, 19, lz); cylinder(3.8, 24); pop();
      }
      push();
      translate(0, -18, 20);
      rotateX(0.45);
      fill(mainC); cylinder(6.5, 25);
      fill(subC);
      push(); translate(0, 0, -6.5); box(3, 24, 4); pop();
      translate(0, -14, 6);
      fill(mainC); box(11, 11, 20);
      drawAnimalEyesAndNose(animal.eyeColor, 9, 10);
      pop();
      break;

    case 'hippo':
      translate(0, -22, 0);
      fill(mainC);
      sphere(24);
      push(); translate(0, 0, -14); sphere(23); pop();
      for (let lx of [-13, 13]) for (let lz of [-18, 14]) {
        push(); translate(lx, 17, lz); cylinder(6.5, 16); pop();
      }
      push();
      translate(0, -6, 28);
      sphere(17);
      translate(0, 4, 12);
      box(26, 18, 18);
      fill(subC);
      translate(0, 4, 2);
      box(22, 4, 15);
      fill(mainC);
      push(); translate(-11, -18, -12); sphere(3.5); pop();
      push(); translate(11, -18, -12); sphere(3.5); pop();
      drawAnimalEyesAndNose(animal.eyeColor, 18, 9);
      pop();
      break;

    case 'crocodile':
      translate(0, -11, 0);
      fill(mainC);
      box(28, 13, 64);
      push(); translate(0, 1, -46); cone(10, 34); pop();
      fill(subC);
      for (let sz = -24; sz <= 20; sz += 10) {
        push(); translate(-6, -8, sz); cone(3.2, 7); pop();
        push(); translate(6, -8, sz); cone(3.2, 7); pop();
      }
      for (let lx of [-15, 15]) for (let lz of [-18, 18]) {
        push(); fill(mainC); translate(lx, 5, lz); box(9, 7, 9); pop();
      }
      push();
      translate(0, -2, 44);
      fill(mainC); box(18, 9, 28);
      drawAnimalEyesAndNose(animal.eyeColor, 14, 6);
      pop();
      break;

    case 'monkey':
      translate(0, -24, 0);
      fill(mainC);
      sphere(15);
      for (let lx of [-9, 9]) {
        push(); translate(lx, 16, 0); cylinder(3.2, 18); pop();
      }
      push(); translate(0, 4, -17); rotateX(-0.85); cylinder(2.2, 32); pop();
      push();
      translate(0, -19, 4);
      fill(mainC); sphere(13);
      translate(0, 1, 4.5); fill(subC); sphere(10.8);
      fill(subC);
      push(); translate(-14, 0, -2); sphere(5.2); pop();
      push(); translate(14, 0, -2); sphere(5.2); pop();
      drawAnimalEyesAndNose('#222222', 8.5, 9.5);
      pop();
      break;

    case 'panda':
      translate(0, -24, 0);
      fill(mainC);
      sphere(22);
      push(); translate(0, -10, 4); fill(subC); torus(16, 6); pop();
      fill(subC);
      for (let lx of [-13, 13]) for (let lz of [-9, 9]) {
        push(); translate(lx, 16, lz); cylinder(6, 17); pop();
      }
      push();
      translate(0, -22, 9);
      fill(mainC); sphere(17);
      fill(subC);
      push(); translate(-12, -13, 0); sphere(5.5); pop();
      push(); translate(12, -13, 0); sphere(5.5); pop();
      push(); translate(-6.5, -2, 14.5); sphere(4.2); pop();
      push(); translate(6.5, -2, 14.5); sphere(4.2); pop();
      drawAnimalEyesAndNose('#ffffff', 11, 15.5);
      pop();
      break;

    case 'kangaroo':
      translate(0, -26, 0);
      fill(mainC);
      sphere(16);
      push(); translate(0, -12, 2); sphere(12); pop();
      push(); translate(0, 4, 11); fill(subC); sphere(10); pop();
      push(); translate(0, 13, -19); rotateX(0.95); fill(mainC); cone(6.5, 36); pop();
      for (let lx of [-9, 9]) {
        push(); translate(lx, 20, 6); box(6.5, 5, 20); pop();
      }
      push();
      translate(0, -24, 6);
      sphere(11.5);
      push(); translate(-4.5, -14, -2); cylinder(2.2, 15); pop();
      push(); translate(4.5, -14, -2); cylinder(2.2, 15); pop();
      drawAnimalEyesAndNose(animal.eyeColor, 8.5, 9.5);
      pop();
      break;

    case 'fox':
      translate(0, -20, 0);
      fill(mainC);
      box(22, 18, 38);
      push(); translate(0, 1, 16); fill(subC); sphere(11); pop();
      for (let lx of [-7.5, 7.5]) for (let lz of [-13, 13]) {
        push(); fill('#2d3436'); translate(lx, 14, lz); cylinder(3.2, 15); pop();
      }
      push();
      translate(0, -3, -25); rotateX(-0.5); fill(mainC); sphere(12);
      translate(0, -6, -7); fill(subC); sphere(7.5);
      pop();
      push();
      translate(0, -11, 22);
      fill(mainC); sphere(12);
      push(); translate(-7.5, -12, 0); cone(4.5, 11); pop();
      push(); translate(7.5, -12, 0); cone(4.5, 11); pop();
      drawAnimalEyesAndNose(animal.eyeColor, 10, 11);
      pop();
      break;

    case 'wolf':
      translate(0, -25, 0);
      fill(mainC);
      box(24, 22, 46);
      push(); translate(0, 1, 18); fill(subC); sphere(12); pop();
      for (let lx of [-8.5, 8.5]) for (let lz of [-15, 15]) {
        push(); translate(lx, 17, lz); cylinder(3.8, 20); pop();
      }
      push(); translate(0, -5, -26); rotateX(-0.6); cylinder(3.8, 26); pop();
      push();
      translate(0, -13, 24);
      sphere(13.5);
      push(); translate(-7.5, -13, 0); cone(4.2, 11); pop();
      push(); translate(7.5, -13, 0); cone(4.2, 11); pop();
      drawAnimalEyesAndNose(animal.eyeColor, 11, 12.5);
      pop();
      break;

    case 'polarbear':
      translate(0, -28, 0);
      fill(mainC);
      sphere(24);
      push(); translate(0, 0, -15); sphere(23); pop();
      for (let lx of [-13, 13]) for (let lz of [-18, 14]) {
        push(); translate(lx, 20, lz); cylinder(6.8, 21); pop();
      }
      push();
      translate(0, -13, 28);
      sphere(17);
      push(); translate(-11, -13, 0); sphere(4.8); pop();
      push(); translate(11, -13, 0); sphere(4.8); pop();
      drawAnimalEyesAndNose(animal.eyeColor, 14, 15.5);
      pop();
      break;
  }

  pop();
}

function drawAnimalEyesAndNose(eyeCol, eyeSpread, noseZ) {
  fill(eyeCol);
  push(); translate(-eyeSpread * 0.45, -3, noseZ * 0.85); sphere(2.3); pop();
  push(); translate(eyeSpread * 0.45, -3, noseZ * 0.85); sphere(2.3); pop();
  fill(25);
  push(); translate(0, 2, noseZ); sphere(3.0); pop();
}

// ============================================================================
// 狀態 1 & 2：開始畫面背景 & 角色建立 3D 預覽（正面直視鏡頭）
// ============================================================================
function renderStartBackground3D() {
  camera(cos(frameCount * 0.008) * 340, -165, sin(frameCount * 0.008) * 340, 0, -40, 0, 0, 1, 0);
  push();
  rotateX(HALF_PI);
  fill(106, 176, 76);
  noStroke();
  plane(1800, 1800);
  pop();

  drawAnimalHouse(ANIMALS_DATA[0], -140, 0, -90);
  drawAnimalHouse(ANIMALS_DATA[5], 140, 0, -90);
  drawAnimal3D(ANIMALS_DATA[1], -75, 0, 45, 0.95);
  drawAnimal3D(ANIMALS_DATA[10], 75, 0, 45, 0.95);
}

function renderCharacterPreview3D() {
  camera(85, -52, 185, 85, -45, 0, 0, 1, 0);

  push();
  translate(85, 2, 0);
  noStroke();
  fill(255, 234, 167);
  cylinder(48, 6);
  pop();

  let faceAngle = sin(frameCount * 0.025) * 0.22;
  drawPlayerStickman(85, 0, 0, faceAngle, frameCount * 0.14, true, 1.35);
}

// ============================================================================
// 狀態 3：3D 動物園探索（含 360° 環顧四周功能）
// ============================================================================
function toggleLookAround360() {
  if (gameState !== 'ZOO') return;
  playClickSound();
  if (!isLookingAround) {
    isLookingAround = true;
    lookAroundTargetYaw = camYaw + TWO_PI;
    showToastMessage('🔭 正在 360° 環顧四周！再次點擊或拖曳滑鼠可隨時停止');
  } else {
    isLookingAround = false;
    showToastMessage('已停止環顧四周');
  }
}

function updateZooMovement() {
  if (isLookingAround) {
    let step = 0.045;
    if (camYaw + step < lookAroundTargetYaw) {
      camYaw += step;
    } else {
      camYaw = lookAroundTargetYaw % TWO_PI;
      isLookingAround = false;
    }
  }

  let moveForward = 0;
  let moveRight = 0;

  if (keysPressed['w'] || keysPressed['W'] || keysPressed['ArrowUp'] || mobileMove.up) moveForward += 1;
  if (keysPressed['s'] || keysPressed['S'] || keysPressed['ArrowDown'] || mobileMove.down) moveForward -= 1;
  if (keysPressed['a'] || keysPressed['A'] || keysPressed['ArrowLeft'] || mobileMove.left) moveRight -= 1;
  if (keysPressed['d'] || keysPressed['D'] || keysPressed['ArrowRight'] || mobileMove.right) moveRight += 1;

  if (moveForward !== 0 || moveRight !== 0) {
    isLookingAround = false;
    playerState.isMoving = true;
    playerState.walkCycle += 0.22;

    let forwardX = -sin(camYaw);
    let forwardZ = -cos(camYaw);
    let rightX = cos(camYaw);
    let rightZ = -sin(camYaw);

    let dx = forwardX * moveForward + rightX * moveRight;
    let dz = forwardZ * moveForward + rightZ * moveRight;
    let len = Math.hypot(dx, dz);
    if (len > 0) {
      dx = (dx / len) * 7.4;
      dz = (dz / len) * 7.4;
    }

    let nextX = constrain(playerState.x + dx, -980, 980);
    if (!checkPlayerCollision(nextX, playerState.z)) {
      playerState.x = nextX;
    }

    let nextZ = constrain(playerState.z + dz, -940, 1020);
    if (!checkPlayerCollision(playerState.x, nextZ)) {
      playerState.z = nextZ;
    }

    playerState.angle = atan2(dx, dz);
  } else {
    playerState.isMoving = false;
  }

  let nearest = null;
  let minDist = 128;
  for (let animal of ANIMALS_DATA) {
    let d = dist(playerState.x, playerState.z, animal.x, animal.z + 65);
    if (d < minDist) {
      minDist = d;
      nearest = animal;
    }
  }

  const promptEl = document.getElementById('enter-prompt');
  if (nearest) {
    currentAnimal = nearest;
    document.getElementById('enter-prompt-text').innerText =
      `靠近【${nearest.name}區】－ 按 E 或點按鈕進入`;
    promptEl.style.display = 'flex';
  } else {
    currentAnimal = null;
    promptEl.style.display = 'none';
  }
}

function checkPlayerCollision(px, pz) {
  const playerRadius = 16;
  for (let obs of worldObstacles) {
    if (
      abs(px - obs.x) < obs.halfW + playerRadius &&
      abs(pz - obs.z) < obs.halfD + playerRadius
    ) {
      return true;
    }
  }
  return false;
}

function renderZooWorld3D() {
  let camDist = 245;
  let camX = playerState.x + sin(camYaw) * camDist * cos(camPitch);
  let camY = -48 - sin(camPitch) * camDist;
  let camZ = playerState.z + cos(camYaw) * camDist * cos(camPitch);
  camera(camX, camY, camZ, playerState.x, -45, playerState.z, 0, 1, 0);

  noStroke();

  push();
  rotateX(HALF_PI);
  fill(108, 182, 78);
  plane(2300, 2300);
  pop();

  push(); translate(60, -0.3, -760); rotateX(HALF_PI); fill(232, 244, 248); ellipse(0, 0, 660, 280); pop();
  push(); translate(-680, -0.3, -340); rotateX(HALF_PI); fill(196, 188, 108); ellipse(0, 0, 620, 960); pop();
  push(); translate(740, -0.3, -240); rotateX(HALF_PI); fill(76, 145, 68); ellipse(0, 0, 560, 980); pop();

  fill(214, 200, 174);
  push(); translate(0, -0.5, 420); rotateX(HALF_PI); plane(96, 1180); pop();
  push(); translate(30, -0.5, -140); rotateX(HALF_PI); ellipse(0, 0, 860, 520); pop();
  push(); translate(30, -0.4, -140); rotateX(HALF_PI); fill(108, 182, 78); ellipse(0, 0, 680, 360); pop();
  fill(214, 200, 174);
  push(); translate(-660, -0.5, -320); rotateX(HALF_PI); plane(75, 860); pop();
  push(); translate(720, -0.5, -240); rotateX(HALF_PI); plane(75, 840); pop();
  push(); translate(50, -0.5, -670); rotateX(HALF_PI); plane(540, 75); pop();
  push(); translate(0, -0.5, 290); rotateX(HALF_PI); plane(760, 75); pop();

  drawMountainCaveTunnel();
  drawZooPerimeterFences();

  const allTrees = getForestAndParkTrees();
  for (let t of allTrees) {
    drawStylizedTree(t.x, 0, t.z);
  }

  for (let animal of ANIMALS_DATA) {
    drawAnimalHouse(animal, animal.x, 0, animal.z);
  }

  drawPlayerStickman(
    playerState.x,
    0,
    playerState.z,
    playerState.angle,
    playerState.walkCycle,
    playerState.isMoving,
    1.0
  );
}

function drawMountainCaveTunnel() {
  push();
  translate(0, 0, 580);
  noStroke();

  fill(112, 118, 122);
  push(); translate(-532, -105, 0); box(910, 210, 160); pop();
  push(); translate(-290, -185, -10); cone(180, 190, 6); pop();
  push(); translate(-600, -195, 10); cone(210, 210, 6); pop();

  push(); translate(532, -105, 0); box(910, 210, 160); pop();
  push(); translate(290, -185, -10); cone(180, 190, 6); pop();
  push(); translate(600, -195, 10); cone(210, 210, 6); pop();

  fill(95, 102, 108);
  push(); translate(0, -172, 0); box(180, 80, 160); pop();

  fill(68, 73, 78);
  push(); translate(-76, -66, 0); box(16, 132, 164); pop();
  push(); translate(76, -66, 0); box(16, 132, 164); pop();

  push();
  translate(0, -152, 83);
  texture(caveSignTexture);
  plane(136, 36);
  pop();

  pop();
}

function drawAnimalHouse(animal, x, y, z) {
  push();
  translate(x, y, z);
  noStroke();

  push();
  translate(0, -0.8, 65);
  rotateX(HALF_PI);
  if (animal.status === 'passed') {
    fill(46, 213, 115, 175);
  } else if (animal.status === 'failed') {
    fill(255, 71, 87, 175);
  } else {
    fill(255, 211, 42, 165);
  }
  ellipse(0, 0, 62, 62);
  pop();

  const style = animal.houseStyle || 'savanna';

  if (style === 'igloo') {
    fill('#dff9fb');
    push(); translate(0, -24, 0); sphere(48); pop();
    fill('#c7ecee');
    push(); translate(0, -18, 40); box(32, 36, 24); pop();
    fill('#22a6b3');
    push(); translate(0, -15, 53); box(20, 30, 3); pop();
    push(); translate(0, -86, 22); texture(signTextures[animal.id]); plane(82, 31); pop();
  } else if (style === 'bamboo') {
    fill('#f6e58d');
    push(); translate(0, -34, 0); box(94, 68, 74); pop();
    fill('#6ab04c');
    for (let cx of [-46, 46]) for (let cz of [-36, 36]) {
      push(); translate(cx, -36, cz); cylinder(4.5, 74); pop();
    }
    fill('#218c74');
    push(); translate(0, -76, 0); box(114, 10, 92); pop();
    push(); translate(0, -88, 0); box(78, 12, 62); pop();
    fill('#535c68');
    push(); translate(0, -22, 38); box(28, 44, 3); pop();
    push(); translate(0, -108, 20); texture(signTextures[animal.id]); plane(82, 31); pop();
  } else if (style === 'water') {
    fill('#48dbfb');
    push(); translate(0, -0.4, 52); rotateX(HALF_PI); plane(106, 42); pop();
    fill('#ffeaa7');
    push(); translate(0, -36, 0); box(98, 72, 74); pop();
    fill('#0abde3');
    push(); translate(0, -82, 0); rotateY(QUARTER_PI); cone(78, 36, 4); pop();
    fill('#833471');
    push(); translate(0, -22, 38); box(28, 44, 3); pop();
    push(); translate(0, -112, 20); texture(signTextures[animal.id]); plane(82, 31); pop();
  } else if (style === 'forest') {
    fill('#d1ccc0');
    push(); translate(0, -38, 0); box(92, 76, 74); pop();
    fill('#2ecc71');
    push(); translate(0, -98, 0); cone(66, 52, 6); pop();
    fill('#6d4c41');
    push(); translate(0, -24, 38); box(28, 48, 3); pop();
    push(); translate(0, -134, 15); texture(signTextures[animal.id]); plane(82, 31); pop();
  } else {
    fill('#faf0ca');
    push(); translate(0, -38, 0); box(102, 76, 78); pop();
    fill(animal.bodyColor);
    push(); translate(0, -88, 0); rotateY(QUARTER_PI); cone(82, 40, 4); pop();
    fill('#795548');
    push(); translate(0, -24, 40); box(30, 48, 3); pop();
    push(); translate(0, -118, 20); texture(signTextures[animal.id]); plane(82, 31); pop();
  }

  pop();
}

function drawStylizedTree(x, y, z) {
  push();
  translate(x, y, z);
  noStroke();
  push();
  translate(0, -26, 0);
  fill(121, 85, 72);
  cylinder(8, 52);
  pop();
  push();
  translate(0, -64, 0);
  fill(46, 125, 50);
  cone(32, 52);
  translate(0, -24, 0);
  fill(67, 160, 71);
  cone(25, 42);
  pop();
  pop();
}

function drawZooPerimeterFences() {
  fill(141, 110, 99);
  for (let x = -1000; x <= 1000; x += 85) {
    push(); translate(x, -16, -960); box(8, 32, 8); pop();
    push(); translate(x, -16, 1040); box(8, 32, 8); pop();
  }
  push(); translate(0, -22, -960); box(2000, 5, 4); pop();
  push(); translate(0, -22, 1040); box(2000, 5, 4); pop();

  for (let z = -960; z <= 1040; z += 85) {
    push(); translate(-1000, -16, z); box(8, 32, 8); pop();
    push(); translate(1000, -16, z); box(8, 32, 8); pop();
  }
  push(); translate(-1000, -22, 40); box(4, 5, 2000); pop();
  push(); translate(1000, -22, 40); box(4, 5, 2000); pop();
}

// ============================================================================
// 狀態 4 & 5：戰鬥舞台 & 高畫質清晰撫摸特寫舞台
// ============================================================================
function renderBattleArena3D() {
  if (playerState.hurtTimer > 0) playerState.hurtTimer = max(0, playerState.hurtTimer - 0.03);
  if (playerState.attackTimer > 0) playerState.attackTimer = max(0, playerState.attackTimer - 0.035);
  if (animalHurtTimer > 0) animalHurtTimer = max(0, animalHurtTimer - 0.035);
  if (animalAttackTimer > 0) animalAttackTimer = max(0, animalAttackTimer - 0.03);
  if (petBounceTimer > 0) petBounceTimer = max(0, petBounceTimer - 0.025);

  noStroke();

  if (gameState === 'BATTLE') {
    camera(0, -105, 290, 0, -35, 0, 0, 1, 0);

    let animalZ = 0;
    let animalX = 85;
    if (battlePhase === 'CHARGE') {
      chargeProgress += 0.028;
      animalX = lerp(260, 85, min(1, chargeProgress));
      animalZ = sin(chargeProgress * PI * 6) * 14;
      if (chargeProgress >= 1) {
        battlePhase = 'QUIZ';
        showQuizPanel();
      }
    }

    push(); rotateX(HALF_PI); fill(116, 188, 86); plane(1400, 1200); pop();
    push(); translate(0, -0.5, 0); rotateX(HALF_PI); fill(245, 235, 205); ellipse(0, 0, 360, 190); pop();
    drawStylizedTree(-220, 0, -340);
    drawStylizedTree(220, 0, -340);

    drawPlayerStickman(-85, 0, 10, HALF_PI - 0.25, frameCount * 0.1, false, 1.15);

    if (currentAnimal) {
      push();
      translate(animalX, 0, animalZ);
      rotateY(-HALF_PI + 0.25);
      drawAnimal3D(currentAnimal, 0, 0, 0, 1.05);
      pop();
    }
  } else if (gameState === 'PET') {
    camera(0, -52, 128, 0, -30, 15, 0, 1, 0);

    push(); rotateX(HALF_PI); fill(125, 200, 95); plane(1400, 1200); pop();
    push(); translate(0, -0.5, 15); rotateX(HALF_PI); fill(255, 240, 248); ellipse(0, 0, 210, 150); pop();

    if (currentAnimal) {
      if (petWalkInProgress < 1.0) {
        petWalkInProgress = min(1.0, petWalkInProgress + 0.03);
      }
      let closeZ = lerp(-70, 22, petWalkInProgress);
      let walkBobY = petWalkInProgress < 1.0 ? -abs(sin(petWalkInProgress * PI * 8)) * 6 : 0;

      push();
      translate(0, walkBobY - 8, closeZ);
      rotateY(0.35 + sin(frameCount * 0.03) * 0.14);
      let fitScale = currentAnimal.bodyScale > 1.35 ? 1.25 : 1.75;
      drawAnimal3D(currentAnimal, 0, 0, 0, fitScale);
      pop();
    }

    for (let i = petHearts.length - 1; i >= 0; i--) {
      let h = petHearts[i];
      h.y -= 1.4;
      h.x += sin(frameCount * 0.1 + i) * 0.5;
      h.life -= 0.018;
      draw3DHeart(h.x, h.y, h.z, h.life);
      if (h.life <= 0) petHearts.splice(i, 1);
    }
  }
}

function draw3DHeart(x, y, z, scaleLife) {
  push();
  translate(x, y, z);
  scale(scaleLife * 0.85);
  noStroke();
  fill(255, 71, 87);
  push(); translate(-5, -3, 0); sphere(6); pop();
  push(); translate(5, -3, 0); sphere(6); pop();
  push(); translate(0, 4, 0); rotateX(PI); cone(9, 13); pop();
  pop();
}

// ============================================================================
// 狀態 6 & 7：遊戲結束與勝利結算 3D 畫面
// ============================================================================
function renderGameOver3D() {
  camera(0, -70, 190, 0, -25, 0, 0, 1, 0);
  noStroke();
  push(); rotateX(HALF_PI); fill(70, 45, 50); plane(800, 800); pop();

  push();
  translate(0, -10, 0);
  rotateZ(HALF_PI);
  drawPlayerStickman(0, 0, 0, 0, 0, false, 1.2);
  pop();
}

function renderVictory3D() {
  camera(0, -85, 240, 0, -45, 0, 0, 1, 0);
  noStroke();
  push(); rotateX(HALF_PI); fill(125, 200, 95); plane(900, 900); pop();

  let jumpY = -abs(sin(frameCount * 0.12)) * 28;
  drawPlayerStickman(0, jumpY, 20, sin(frameCount * 0.05) * 0.5, frameCount * 0.25, true, 1.25);

  drawAnimal3D(ANIMALS_DATA[0], -100, 0, -40, 0.85);
  drawAnimal3D(ANIMALS_DATA[1], 100, 0, -40, 0.8);
  drawAnimal3D(ANIMALS_DATA[5], -50, 0, -85, 0.9);
  drawAnimal3D(ANIMALS_DATA[6], 50, 0, -85, 0.8);
}

// ============================================================================
// 戰鬥問答與撫摸流程
// ============================================================================
function startAnimalBattle(animal) {
  playClickSound();
  isLookingAround = false;
  currentAnimal = animal;
  gameState = 'BATTLE';
  battlePhase = 'CHARGE';
  chargeProgress = 0;
  currentQuestionIdx = 0;
  animalHP = 3;
  playerState.hearts = 3;
  hintUsedInBattle = false;
  eliminatedOptionIdx = -1;
  hintTextVisible = false;
  questionAnswered = false;

  document.getElementById('enter-prompt').style.display = 'none';
  document.getElementById('quiz-overlay').style.display = 'none';
  document.getElementById('pet-overlay').style.display = 'none';
  playAnimalVoice(animal, false);
  updateHUD();
}

function showQuizPanel() {
  const qObj = currentAnimal.questions[currentQuestionIdx];
  eliminatedOptionIdx = -1;
  hintTextVisible = false;
  questionAnswered = false;

  document.getElementById('battle-animal-title').innerText =
    `⚔️ ${playerConfig.name} vs 【${currentAnimal.name}】 (${currentQuestionIdx + 1} / 3 題)`;
  document.getElementById('animal-hp-bar').innerText =
    `動物體力：${'❤️'.repeat(animalHP)}${'🖤'.repeat(3 - animalHP)}`;
  document.getElementById('player-hp-bar').innerText =
    `${playerConfig.name}的愛心：${'💖'.repeat(playerState.hearts)}${'💔'.repeat(3 - playerState.hearts)}`;

  document.getElementById('quiz-question').innerText = qObj.q;
  document.getElementById('quiz-hint-box').style.display = 'none';
  document.getElementById('quiz-hint-box').innerText = `💡 提示：${qObj.hint}`;
  document.getElementById('quiz-exp-box').style.display = 'none';
  document.getElementById('btn-next-question').style.display = 'none';

  const hintBtn = document.getElementById('btn-use-hint');
  hintBtn.disabled = hintUsedInBattle;
  hintBtn.innerText = hintUsedInBattle ? '💡 提示已使用' : '💡 使用提示 (每關1次)';

  const optionsContainer = document.getElementById('quiz-options');
  optionsContainer.innerHTML = '';
  const labels = ['A', 'B', 'C', 'D'];
  qObj.options.forEach((optText, idx) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-opt-btn';
    btn.id = `opt-btn-${idx}`;
    btn.innerText = `${labels[idx]}. ${optText}`;
    btn.onclick = () => handleAnswerSubmit(idx);
    optionsContainer.appendChild(btn);
  });

  document.getElementById('quiz-overlay').style.display = 'flex';
}

function useBattleHint() {
  if (hintUsedInBattle || questionAnswered) return;
  playClickSound();
  hintUsedInBattle = true;
  hintTextVisible = true;

  const qObj = currentAnimal.questions[currentQuestionIdx];
  document.getElementById('quiz-hint-box').style.display = 'block';

  let wrongIndices = [];
  for (let i = 0; i < 4; i++) {
    if (i !== qObj.ans) wrongIndices.push(i);
  }
  eliminatedOptionIdx = wrongIndices[Math.floor(Math.random() * wrongIndices.length)];
  const targetBtn = document.getElementById(`opt-btn-${eliminatedOptionIdx}`);
  if (targetBtn) {
    targetBtn.disabled = true;
    targetBtn.style.opacity = '0.35';
    targetBtn.style.textDecoration = 'line-through';
    targetBtn.innerText += ' (已排除)';
  }

  const hintBtn = document.getElementById('btn-use-hint');
  hintBtn.disabled = true;
  hintBtn.innerText = '💡 提示已使用';
}

function handleAnswerSubmit(selectedIdx) {
  if (questionAnswered) return;
  questionAnswered = true;

  const qObj = currentAnimal.questions[currentQuestionIdx];
  const isCorrect = selectedIdx === qObj.ans;

  for (let i = 0; i < 4; i++) {
    const btn = document.getElementById(`opt-btn-${i}`);
    btn.disabled = true;
    if (i === qObj.ans) {
      btn.style.background = '#2ed573';
      btn.style.color = '#fff';
    } else if (i === selectedIdx && !isCorrect) {
      btn.style.background = '#ff4757';
      btn.style.color = '#fff';
    }
  }

  const expBox = document.getElementById('quiz-exp-box');
  expBox.style.display = 'block';

  if (isCorrect) {
    animalHP = max(0, animalHP - 1);
    playerState.attackTimer = 1.0;
    animalHurtTimer = 1.0;
    playAttackHitSound();
    expBox.innerHTML = `<strong style="color:#2ed573;">✅ 答對了！${playerConfig.name}成功攻擊了${currentAnimal.name}！</strong><br>📖 解析：${qObj.exp}`;
  } else {
    playerState.hearts = max(0, playerState.hearts - 1);
    animalAttackTimer = 1.0;
    playerState.hurtTimer = 1.0;
    playPlayerHurtSound();
    playAnimalVoice(currentAnimal, false);
    expBox.innerHTML = `<strong style="color:#ff4757;">❌ 答錯了！${currentAnimal.name}反擊讓${playerConfig.name}失去 1 顆心！</strong><br>📖 解析：${qObj.exp}`;
  }

  document.getElementById('animal-hp-bar').innerText =
    `動物體力：${'❤️'.repeat(animalHP)}${'🖤'.repeat(3 - animalHP)}`;
  document.getElementById('player-hp-bar').innerText =
    `${playerConfig.name}的愛心：${'💖'.repeat(playerState.hearts)}${'💔'.repeat(3 - playerState.hearts)}`;
  updateHUD();

  const nextBtn = document.getElementById('btn-next-question');
  nextBtn.style.display = 'inline-block';
  if (playerState.hearts <= 0) {
    nextBtn.innerText = '查看戰鬥結果';
  } else if (currentQuestionIdx >= 2) {
    nextBtn.innerText = '完成本關挑戰！';
  } else {
    nextBtn.innerText = '下一題 ➡️';
  }
}

function advanceBattleStep() {
  playClickSound();

  if (playerState.hearts <= 0) {
    currentAnimal.status = 'failed';
    playerState.scars += 1;
    cachedFaceScars = -1;
    ensurePlayerFaceTexture();
    updateHUD();

    document.getElementById('quiz-overlay').style.display = 'none';

    if (playerState.scars >= 5) {
      gameState = 'GAMEOVER';
      playDeathSound();
      document.getElementById('gameover-text').innerHTML =
        `探險家 <strong>${playerConfig.name}</strong> 累積失敗滿 <strong>5 關</strong>，身上留下了 5 道深深的疤痕，體力耗盡倒下了！`;
      document.getElementById('gameover-overlay').style.display = 'flex';
    } else {
      showToastMessage(`💔 挑戰失敗！${playerConfig.name}的臉上多了一道疤痕（目前 ${playerState.scars} / 5 條疤）`);
      gameState = 'ZOO';
      playerState.hearts = 3;
      updateHUD();
    }
    return;
  }

  if (currentQuestionIdx >= 2) {
    currentAnimal.status = 'passed';
    gameState = 'PET';
    petCount = 0;
    petWalkInProgress = 0;
    document.getElementById('quiz-overlay').style.display = 'none';
    document.getElementById('pet-title').innerText = `🎉 恭喜 ${playerConfig.name} 通過【${currentAnimal.name}區】！`;
    document.getElementById('pet-status-text').innerText = `${currentAnimal.name}走近螢幕前想讓你摸摸牠！直接點擊動物或按「✋ 撫摸」`;
    document.getElementById('pet-overlay').style.display = 'flex';
    updateHUD();
    return;
  }

  currentQuestionIdx += 1;
  showQuizPanel();
}

function triggerPetAnimal() {
  if (gameState !== 'PET' || !currentAnimal) return;
  petBounceTimer = 1.0;
  petCount += 1;
  playAnimalVoice(currentAnimal, true);

  for (let i = 0; i < 6; i++) {
    petHearts.push({
      x: random(-28, 28),
      y: -38 + random(-12, 12),
      z: 28 + random(-12, 12),
      life: 1.0
    });
  }
  document.getElementById('pet-status-text').innerText =
    `💖 ${playerConfig.name} 溫柔地撫摸了${currentAnimal.name}（已互動 ${petCount} 次），聽聽牠開心的叫聲！`;
}

function finishPettingAndReturn() {
  playClickSound();
  document.getElementById('pet-overlay').style.display = 'none';
  playerState.hearts = 3;

  const unplayedCount = ANIMALS_DATA.filter((a) => a.status === 'unplayed').length;
  if (unplayedCount === 0 && playerState.scars < 5) {
    gameState = 'VICTORY';
    playVictorySound();
    const passedCount = ANIMALS_DATA.filter((a) => a.status === 'passed').length;
    const failedCount = ANIMALS_DATA.filter((a) => a.status === 'failed').length;
    document.getElementById('victory-stats').innerHTML =
      `🏆 恭喜探險家 <strong>${playerConfig.name}</strong> 完成全園 15 個動物園區挑戰！<br><br>` +
      `✅ 通過關卡數：<strong>${passedCount}</strong> 關<br>` +
      `❌ 失敗關卡數：<strong>${failedCount}</strong> 關<br>` +
      `🩹 身上英勇疤痕數：<strong>${playerState.scars}</strong> 條`;
    document.getElementById('victory-overlay').style.display = 'flex';
  } else {
    gameState = 'ZOO';
    showToastMessage(`✨ ${playerConfig.name} 已完成【${currentAnimal.name}區】！繼續探索其他生態區吧！`);
  }
  updateHUD();
}

// ============================================================================
// 動物園地圖系統
// ============================================================================
function openZooMap() {
  playClickSound();
  isLookingAround = false;
  const grid = document.getElementById('map-grid');
  grid.innerHTML = '';

  ANIMALS_DATA.forEach((animal) => {
    const item = document.createElement('button');
    item.className = 'map-zone-btn';

    let statusBadge = '🟡 未挑戰';
    if (animal.status === 'passed') {
      item.style.borderColor = '#2ed573';
      item.style.background = '#e8fdf0';
      statusBadge = '🟢 已通過';
    } else if (animal.status === 'failed') {
      item.style.borderColor = '#ff4757';
      item.style.background = '#ffecee';
      statusBadge = '🔴 已失敗';
    }

    item.innerHTML = `<div style="font-size:17px;font-weight:bold;">${animal.name}區</div><div style="font-size:13px;margin-top:4px;">${statusBadge}</div>`;
    item.onclick = () => {
      playClickSound();
      playerState.x = animal.x;
      playerState.z = animal.z + 85;
      playerState.angle = Math.PI;
      camYaw = 0;
      document.getElementById('map-overlay').style.display = 'none';
      if (gameState !== 'ZOO') {
        document.getElementById('quiz-overlay').style.display = 'none';
        document.getElementById('pet-overlay').style.display = 'none';
        gameState = 'ZOO';
      }
      showToastMessage(`🗺️ ${playerConfig.name} 已移動至【${animal.name}區】門口！`);
    };
    grid.appendChild(item);
  });

  document.getElementById('map-overlay').style.display = 'flex';
}

// ============================================================================
// HUD、通知與重來
// ============================================================================
function updateHUD() {
  const passedCount = ANIMALS_DATA.filter((a) => a.status === 'passed').length;
  const failedCount = ANIMALS_DATA.filter((a) => a.status === 'failed').length;
  let zoneName = '入口樹林區';
  if (currentAnimal) {
    zoneName = `${currentAnimal.name}區`;
  } else if (playerState.z < 500) {
    zoneName = '動物園主園區';
  } else if (playerState.z <= 660) {
    zoneName = '山洞隧道';
  }

  document.getElementById('hud-player-name').innerText = `🧑‍🌾 探險家：${playerConfig.name}`;
  document.getElementById('hud-zone').innerText = `📍 ${zoneName}`;
  document.getElementById('hud-hearts').innerText = `💖 愛心：${playerState.hearts} / 3`;
  document.getElementById('hud-passed').innerText = `✅ 通過：${passedCount} / 15`;
  document.getElementById('hud-failed').innerText = `❌ 失敗：${failedCount}`;
  document.getElementById('hud-scars').innerText = `🩹 疤痕：${playerState.scars} / 5`;

  const showInGameUI = ['ZOO', 'BATTLE', 'PET'].includes(gameState);
  document.getElementById('top-hud').style.display = showInGameUI ? 'flex' : 'none';
  document.getElementById('mobile-dpad').style.display = gameState === 'ZOO' ? 'grid' : 'none';
}

let toastTimeout = null;
function showToastMessage(msg) {
  const toast = document.getElementById('toast-banner');
  toast.innerText = msg;
  toast.style.display = 'block';
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.style.display = 'none';
  }, 3800);
}

function restartFullGame() {
  playClickSound();
  isLookingAround = false;
  ANIMALS_DATA.forEach((a) => (a.status = 'unplayed'));
  playerState.x = 0;
  playerState.z = 960;
  playerState.angle = Math.PI;
  playerState.hearts = 3;
  playerState.scars = 0;
  playerState.hurtTimer = 0;
  playerState.attackTimer = 0;
  cachedFaceScars = -1;
  ensurePlayerFaceTexture();
  currentAnimal = null;
  camYaw = 0;
  camPitch = 0.28;

  ['create-overlay', 'map-overlay', 'quiz-overlay', 'pet-overlay', 'gameover-overlay', 'victory-overlay', 'help-overlay', 'enter-prompt'].forEach((id) => {
    document.getElementById(id).style.display = 'none';
  });
  gameState = 'START';
  document.getElementById('start-overlay').style.display = 'flex';
  updateHUD();
}

// ============================================================================
// 鍵盤、滑鼠與撫摸點擊事件
// ============================================================================
function keyPressed() {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

  keysPressed[key] = true;
  if ((key === 'm' || key === 'M') && ['ZOO', 'BATTLE', 'PET'].includes(gameState)) {
    const mapEl = document.getElementById('map-overlay');
    if (mapEl.style.display === 'flex') {
      mapEl.style.display = 'none';
    } else {
      openZooMap();
    }
  }
  if ((key === 'v' || key === 'V') && gameState === 'ZOO') {
    toggleLookAround360();
  }
  if ((key === 'e' || key === 'E') && gameState === 'ZOO' && currentAnimal) {
    startAnimalBattle(currentAnimal);
  }
}

function keyReleased() {
  keysPressed[key] = false;
}

function mousePressed() {
  if (gameState === 'PET' && mouseX > width * 0.2 && mouseX < width * 0.8 && mouseY > height * 0.12 && mouseY < height * 0.72) {
    triggerPetAnimal();
    return;
  }
  if (gameState === 'ZOO') {
    isLookingAround = false;
    isDraggingCam = true;
    prevMouseX = mouseX;
    prevMouseY = mouseY;
  }
}

function mouseDragged() {
  if (isDraggingCam && gameState === 'ZOO') {
    let dx = mouseX - prevMouseX;
    let dy = mouseY - prevMouseY;
    camYaw -= dx * 0.007;
    camPitch = constrain(camPitch + dy * 0.005, 0.12, 0.85);
    prevMouseX = mouseX;
    prevMouseY = mouseY;
  }
}

function mouseReleased() {
  isDraggingCam = false;
}

// ============================================================================
// CSS 與 HTML 介面建構
// ============================================================================
function injectGameStylesAndUI() {
  const style = document.createElement('style');
  style.innerHTML = `
    * { box-sizing: border-box; font-family: "Microsoft JhengHei", "PingFang TC", sans-serif; }
    body { margin: 0; overflow: hidden; background: #87ceeb; user-select: none; }
    input[type="text"] { user-select: text; }
    .overlay-screen {
      position: fixed; inset: 0; z-index: 30;
      display: flex; align-items: center; justify-content: center;
      background: rgba(15, 25, 35, 0.55); backdrop-filter: blur(4px);
      padding: 16px;
    }
    .panel-card {
      background: rgba(255, 255, 255, 0.97); color: #2d3436;
      border-radius: 20px; padding: 20px 24px;
      max-width: 680px; width: 100%; max-height: 88vh; overflow-y: auto;
      box-shadow: 0 14px 36px rgba(0,0,0,0.28); border: 3px solid #ffeaa7;
    }
    .primary-btn {
      background: linear-gradient(135deg, #ff9f43, #ee5253); color: #fff;
      border: none; border-radius: 12px; padding: 11px 22px;
      font-size: 17px; font-weight: bold; cursor: pointer;
      box-shadow: 0 4px 12px rgba(238,82,83,0.35); transition: transform 0.12s;
    }
    .primary-btn:hover { transform: scale(1.04); }
    .secondary-btn {
      background: #dfe6e9; color: #2d3436; border: 2px solid #b2bec3;
      border-radius: 10px; padding: 6px 12px; font-size: 13.5px; font-weight: bold; cursor: pointer;
    }
    .secondary-btn.active { background: #0984e3; color: #fff; border-color: #0984e3; }
    #top-hud {
      position: fixed; top: 10px; left: 10px; right: 10px; z-index: 25;
      display: none; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between;
      background: rgba(255, 255, 255, 0.94); padding: 8px 14px; border-radius: 14px;
      box-shadow: 0 4px 14px rgba(0,0,0,0.18); font-size: 13px; font-weight: bold;
    }
    .hud-group { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    #toast-banner {
      position: fixed; top: 76px; left: 50%; transform: translateX(-50%); z-index: 45;
      display: none; background: #2d3436; color: #ffeaa7; padding: 10px 22px;
      border-radius: 30px; font-size: 15px; font-weight: bold;
      box-shadow: 0 6px 20px rgba(0,0,0,0.3); text-align: center; max-width: 90vw;
    }
    #enter-prompt {
      position: fixed; bottom: 118px; left: 50%; transform: translateX(-50%); z-index: 25;
      display: none; align-items: center; gap: 12px;
      background: rgba(45, 52, 54, 0.95); color: #fff; padding: 11px 20px;
      border-radius: 16px; border: 2px solid #ffeaa7; font-weight: bold;
    }
    .quiz-opt-btn {
      width: 100%; text-align: left; padding: 10px 14px; margin: 5px 0;
      border-radius: 10px; border: 2px solid #dfe6e9; background: #f8f9fa;
      font-size: 15px; font-weight: bold; cursor: pointer; transition: 0.15s;
    }
    .quiz-opt-btn:hover:not(:disabled) { background: #e3f2fd; border-color: #0984e3; }
    .map-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
      gap: 10px; margin: 14px 0;
    }
    .map-zone-btn {
      padding: 10px; border-radius: 12px; border: 2px solid #fdcb6e;
      background: #fffdf5; cursor: pointer; text-align: center;
    }
    #mobile-dpad {
      position: fixed; bottom: 18px; left: 18px; z-index: 25;
      display: none; grid-template-columns: repeat(3, 46px); grid-template-rows: repeat(3, 46px); gap: 4px;
    }
    .dpad-btn {
      background: rgba(255,255,255,0.88); border: 2px solid #636e72; border-radius: 10px;
      font-size: 17px; font-weight: bold; display: flex; align-items: center; justify-content: center;
    }
    @media (max-width: 768px) {
      .panel-card { padding: 15px; }
      #top-hud { font-size: 12px; }
    }
  `;
  document.head.appendChild(style);

  const hud = document.createElement('div');
  hud.id = 'top-hud';
  hud.innerHTML = `
    <div class="hud-group">
      <span id="hud-player-name" style="color:#0984e3;">🧑‍🌾 探險家：小探險家</span>
      <span id="hud-zone">📍 入口樹林區</span>
      <span id="hud-hearts">💖 愛心：3 / 3</span>
      <span id="hud-passed">✅ 通過：0 / 15</span>
      <span id="hud-failed">❌ 失敗：0</span>
      <span id="hud-scars">🩹 疤痕：0 / 5</span>
    </div>
    <div class="hud-group">
      <button id="btn-look-around" class="secondary-btn" title="360° 環顧四周景物 (快捷鍵 V)">🔭 環顧四周 (V)</button>
      <button id="btn-open-map" class="secondary-btn" title="開啟 15 園區地圖並傳送 (快捷鍵 M)">🗺️ 地圖 (M)</button>
      <button id="btn-open-help" class="secondary-btn" title="查看遊戲規則與按鍵用途說明">❓ 說明</button>
      <button id="btn-mute" class="secondary-btn" title="切換靜音或開啟音效">🔊 音效開</button>
      <input id="volume-slider" type="range" min="0" max="1" step="0.05" value="0.6" title="調整遊戲音效音量" style="width:65px;cursor:pointer;">
      <button id="btn-hud-restart" class="secondary-btn" title="清除進度從頭開始遊戲">🔄 重來</button>
    </div>
  `;
  document.body.appendChild(hud);

  const toast = document.createElement('div');
  toast.id = 'toast-banner';
  document.body.appendChild(toast);

  const enterPrompt = document.createElement('div');
  enterPrompt.id = 'enter-prompt';
  enterPrompt.innerHTML = `
    <span id="enter-prompt-text">按 E 或點按鈕進入</span>
    <button id="btn-enter-zone" class="primary-btn" style="padding:8px 16px;font-size:15px;">進入挑戰</button>
  `;
  document.body.appendChild(enterPrompt);

  const dpad = document.createElement('div');
  dpad.id = 'mobile-dpad';
  dpad.innerHTML = `
    <div></div><button id="pad-up" class="dpad-btn">▲</button><div></div>
    <button id="pad-left" class="dpad-btn">◀</button><div></div><button id="pad-right" class="dpad-btn">▶</button>
    <div></div><button id="pad-down" class="dpad-btn">▼</button><div></div>
  `;
  document.body.appendChild(dpad);

  // 1. 開始畫面
  const startOverlay = document.createElement('div');
  startOverlay.id = 'start-overlay';
  startOverlay.className = 'overlay-screen';
  startOverlay.innerHTML = `
    <div class="panel-card" style="text-align:center;">
      <h1 style="margin:0 0 10px;color:#e17055;font-size:27px;">🦁 3D 動物園問答對戰大冒險 🐼</h1>
      <p style="font-size:14px;line-height:1.6;text-align:left;background:#fff9e6;padding:12px 16px;border-radius:12px;">
        <strong>📖 完整遊戲說明：</strong><br>
        1. 穿過<strong>入口樹林</strong>與<strong>岩石山洞隧道</strong>，即可進入五大主題生態區的動物園，自由探索 <strong>15 個動物館舍</strong>！<br>
        2. 進入園區會與動物進行 <strong>3 題四選一自然知識問答</strong>：答對攻擊動物；答錯扣 1 顆心（每場 3 顆心）。<br>
        3. 若 3 顆心用完代表該關失敗，臉上或手臂會留下 <strong>1 條真實疤痕</strong>；<strong>累積失敗滿 5 關即死亡結束</strong>！<br>
        4. 每關可使用 1 次「<strong>💡 提示</strong>」刪去 1 個錯誤選項；通關後動物會走到螢幕前讓你「<strong>✋ 撫摸</strong>」並發出開心叫聲！<br><br>
        <strong>🎮 操作與按鈕用途說明：</strong><br>
        • <strong>移動與環顧</strong>：WASD / 方向鍵移動，滑鼠拖曳轉視角，或按 <strong>🔭 環顧四周 (V)</strong> 360° 環視。<br>
        • <strong>進入園區</strong>：靠近動物房子時按 <strong>E 鍵</strong> 或點「進入挑戰」按鈕。<br>
        • <strong>功能按鈕</strong>：<strong>🗺️ 地圖 (M)</strong> 查看進度並傳送；<strong>🔊/滑桿</strong> 調整音效；<strong>🔄 重來</strong> 重置遊戲。
      </p>
      <div style="margin:12px 0;display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap;">
        <label for="start-name-input" style="font-weight:bold;font-size:16px;">🧑‍🌾 幫你的探險家取名字：</label>
        <input id="start-name-input" type="text" maxlength="10" value="小探險家" placeholder="輸入你的名字..."
          style="padding:8px 14px;font-size:16px;border-radius:10px;border:2px solid #ff9f43;width:180px;text-align:center;font-weight:bold;">
      </div>
      <button id="btn-go-create" class="primary-btn" style="margin-top:4px;font-size:19px;padding:12px 34px;">🚀 開始遊戲</button>
    </div>
  `;
  document.body.appendChild(startOverlay);

  // 2. 角色建立畫面
  const createOverlay = document.createElement('div');
  createOverlay.id = 'create-overlay';
  createOverlay.className = 'overlay-screen';
  createOverlay.style.display = 'none';
  createOverlay.style.justifyContent = 'flex-start';
  createOverlay.style.background = 'rgba(15, 25, 35, 0.25)';
  createOverlay.innerHTML = `
    <div class="panel-card" style="max-width:420px;margin-left:3%;">
      <h2 style="margin:0 0 8px;color:#0984e3;">🎨 建立你的 3D 探險家角色</h2>
      <p style="font-size:13px;color:#636e72;margin:0 0 10px;">右側可即時預覽你的正面表情、髮型、服裝與運動鞋！</p>

      <div style="margin-bottom:10px;">
        <strong>1. 角色名字：</strong>
        <input id="create-name-input" type="text" maxlength="10" value="小探險家"
          style="padding:5px 10px;font-size:14px;border-radius:8px;border:2px solid #0984e3;width:150px;font-weight:bold;">
      </div>

      <div style="margin-bottom:10px;">
        <strong>2. 選擇性別：</strong><br>
        <button class="secondary-btn active" data-gender="female">👧 女生</button>
        <button class="secondary-btn" data-gender="male">👦 男生</button>
      </div>

      <div id="female-outfit-group" style="margin-bottom:10px;">
        <strong>3. 女生穿搭選擇：</strong><br>
        <button class="secondary-btn active" data-outfit="pants">👖 休閒長褲</button>
        <button class="secondary-btn" data-outfit="skirt">👗 百褶短裙</button>
      </div>

      <div style="margin-bottom:10px;">
        <strong>4. 選擇頭髮長度：</strong><br>
        <button class="secondary-btn active" data-hairlen="long">長髮</button>
        <button class="secondary-btn" data-hairlen="medium">中長髮</button>
        <button class="secondary-btn" data-hairlen="short">短髮</button>
      </div>

      <div id="long-hair-style-group" style="margin-bottom:10px;">
        <strong>5. 長髮專屬造型：</strong><br>
        <button class="secondary-btn active" data-hairstyle="bun">🍡 包包頭</button>
        <button class="secondary-btn" data-hairstyle="braid">🎀 雙辮子</button>
        <button class="secondary-btn" data-hairstyle="ponytail">🐎 高馬尾</button>
      </div>

      <div style="margin-bottom:14px;">
        <strong>6. 選擇頭髮顏色：</strong><br>
        <input id="hair-color-picker" type="color" value="#3b2314" style="width:55px;height:32px;border:none;cursor:pointer;vertical-align:middle;">
        <button class="secondary-btn" data-haircol="#3b2314">深棕</button>
        <button class="secondary-btn" data-haircol="#1e272e">烏黑</button>
        <button class="secondary-btn" data-haircol="#f39c12">金橘</button>
        <button class="secondary-btn" data-haircol="#ff7675">櫻粉</button>
      </div>

      <button id="btn-enter-zoo" class="primary-btn" style="width:100%;">🌲 完成建立，出發前往動物園！</button>
    </div>
  `;
  document.body.appendChild(createOverlay);

  // 3. 動物園地圖視窗
  const mapOverlay = document.createElement('div');
  mapOverlay.id = 'map-overlay';
  mapOverlay.className = 'overlay-screen';
  mapOverlay.style.display = 'none';
  mapOverlay.innerHTML = `
    <div class="panel-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;">🗺️ 動物園五大生態區導覽地圖 (15 區)</h2>
        <button id="btn-close-map" class="secondary-btn">✖ 關閉</button>
      </div>
      <p style="font-size:13px;color:#636e72;margin:6px 0;">點擊任一動物園區，即可直接移動到該園區門口！</p>
      <div id="map-grid" class="map-grid"></div>
    </div>
  `;
  document.body.appendChild(mapOverlay);

  // 4. 問答戰鬥視窗
  const quizOverlay = document.createElement('div');
  quizOverlay.id = 'quiz-overlay';
  quizOverlay.className = 'overlay-screen';
  quizOverlay.style.display = 'none';
  quizOverlay.style.background = 'rgba(0,0,0,0.22)';
  quizOverlay.style.alignItems = 'flex-end';
  quizOverlay.innerHTML = `
    <div class="panel-card" style="max-width:740px;margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
        <strong id="battle-animal-title" style="font-size:17px;color:#d63031;">⚔️ 動物挑戰</strong>
        <span id="animal-hp-bar" style="font-weight:bold;">動物體力：❤️❤️❤️</span>
        <span id="player-hp-bar" style="font-weight:bold;">你的愛心：💖💖💖</span>
      </div>
      <div id="quiz-question" style="font-size:16.5px;font-weight:bold;margin-bottom:10px;line-height:1.5;">題目載入中...</div>
      <div id="quiz-hint-box" style="display:none;background:#fff3cd;color:#856404;padding:8px 12px;border-radius:8px;margin-bottom:8px;font-size:14px;"></div>
      <div id="quiz-options"></div>
      <div id="quiz-exp-box" style="display:none;background:#f1f2f6;padding:10px 12px;border-radius:8px;margin-top:8px;font-size:14px;line-height:1.5;"></div>
      <div style="display:flex;justify-content:space-between;margin-top:12px;">
        <button id="btn-use-hint" class="secondary-btn" title="顯示題目提示並刪除一個錯誤選項（每關限用一次）">💡 使用提示 (每關1次)</button>
        <button id="btn-next-question" class="primary-btn" style="display:none;padding:9px 20px;font-size:15px;">下一題 ➡️</button>
      </div>
    </div>
  `;
  document.body.appendChild(quizOverlay);

  // 5. 通關撫摸互動視窗
  const petOverlay = document.createElement('div');
  petOverlay.id = 'pet-overlay';
  petOverlay.className = 'overlay-screen';
  petOverlay.style.display = 'none';
  petOverlay.style.background = 'transparent';
  petOverlay.style.pointerEvents = 'none';
  petOverlay.style.alignItems = 'flex-end';
  petOverlay.innerHTML = `
    <div class="panel-card" style="text-align:center;max-width:560px;margin-bottom:10px;padding:14px 20px;pointer-events:auto;">
      <h2 id="pet-title" style="margin:0 0 6px;color:#e84393;font-size:19px;">🎉 動物變得溫柔了！</h2>
      <p id="pet-status-text" style="margin:0 0 10px;font-size:14px;">直接點擊畫面中央的動物，或按下方「✋ 撫摸」按鈕！</p>
      <div style="display:flex;gap:12px;justify-content:center;">
        <button id="btn-pet-animal" class="primary-btn" style="background:linear-gradient(135deg,#fd79a8,#e84393);padding:10px 20px;font-size:16px;">✋ 撫摸動物</button>
        <button id="btn-finish-pet" class="secondary-btn" style="font-size:15px;padding:10px 18px;">🌳 返回動物園</button>
      </div>
    </div>
  `;
  document.body.appendChild(petOverlay);

  // 6. 遊戲結束畫面
  const gameOverOverlay = document.createElement('div');
  gameOverOverlay.id = 'gameover-overlay';
  gameOverOverlay.className = 'overlay-screen';
  gameOverOverlay.style.display = 'none';
  gameOverOverlay.innerHTML = `
    <div class="panel-card" style="text-align:center;border-color:#ff4757;">
      <h1 style="color:#ff4757;margin:0 0 10px;">💀 探險家倒下了... 遊戲結束</h1>
      <p id="gameover-text" style="font-size:16px;line-height:1.6;">你累積失敗滿 <strong>5 關</strong>，身上留下了 5 道深深的疤痕，體力耗盡無法繼續冒險！</p>
      <button id="btn-gameover-restart" class="primary-btn" style="margin-top:12px;">🔄 重新開始，從頭挑戰</button>
    </div>
  `;
  document.body.appendChild(gameOverOverlay);

  // 7. 勝利結算畫面
  const victoryOverlay = document.createElement('div');
  victoryOverlay.id = 'victory-overlay';
  victoryOverlay.className = 'overlay-screen';
  victoryOverlay.style.display = 'none';
  victoryOverlay.innerHTML = `
    <div class="panel-card" style="text-align:center;border-color:#2ed573;">
      <h1 style="color:#2ed573;margin:0 0 10px;">🎊 恭喜通關！傳奇動物園大師！ 🎊</h1>
      <p id="victory-stats" style="font-size:16px;line-height:1.7;background:#f1f9f4;padding:14px;border-radius:12px;"></p>
      <button id="btn-victory-restart" class="primary-btn" style="margin-top:12px;">🔄 再玩一次</button>
    </div>
  `;
  document.body.appendChild(victoryOverlay);

  // 8. 說明視窗
  const helpOverlay = document.createElement('div');
  helpOverlay.id = 'help-overlay';
  helpOverlay.className = 'overlay-screen';
  helpOverlay.style.display = 'none';
  helpOverlay.innerHTML = `
    <div class="panel-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;">📖 操作與按鈕功能說明</h2>
        <button id="btn-close-help" class="secondary-btn">✖ 關閉</button>
      </div>
      <ul style="line-height:1.8;font-size:15px;">
        <li><strong>五大主題生態區</strong>：穿過樹林與挑高岩石山洞後，動物園分為北區極地雪原、西區非洲草原、中央水岸濕地、南區竹林與東區迷霧森林。</li>
        <li><strong>移動與碰撞</strong>：按 <code>W A S D</code> 或方向鍵（手機用左下虛擬按鍵）移動；所有建築與山壁皆有實體碰撞無法穿過。</li>
        <li><strong>🔭 環顧四周 (V)</strong>：按按鈕或 <code>V</code> 鍵即可 360° 環視周遭環境；按住滑鼠左鍵拖曳也能自由轉動視角。</li>
        <li><strong>進入園區</strong>：走到動物房子門口顯示提示時，按 <code>E 鍵</code> 或點「進入挑戰」。</li>
        <li><strong>🗺️ 地圖 (M)</strong>：查看 15 區通關狀態，點選園區可直接移動到門口。</li>
        <li><strong>✋ 撫摸</strong>：通關後動物會走到畫面中央特寫給你摸，直接點動物或按「撫摸」按鈕即可互動聽叫聲。</li>
      </ul>
    </div>
  `;
  document.body.appendChild(helpOverlay);
}

// ============================================================================
// 綁定事件
// ============================================================================
function bindUIEvents() {
  const startNameInput = document.getElementById('start-name-input');
  const createNameInput = document.getElementById('create-name-input');

  document.getElementById('btn-go-create').onclick = () => {
    playClickSound();
    const typedName = startNameInput.value.trim();
    playerConfig.name = typedName || '小探險家';
    createNameInput.value = playerConfig.name;
    document.getElementById('start-overlay').style.display = 'none';
    document.getElementById('create-overlay').style.display = 'flex';
    gameState = 'CREATE';
  };

  createNameInput.oninput = (e) => {
    playerConfig.name = e.target.value.trim() || '小探險家';
  };

  document.querySelectorAll('[data-gender]').forEach((btn) => {
    btn.onclick = () => {
      playClickSound();
      document.querySelectorAll('[data-gender]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      playerConfig.gender = btn.dataset.gender;
      document.getElementById('female-outfit-group').style.display =
        playerConfig.gender === 'female' ? 'block' : 'none';
    };
  });

  document.querySelectorAll('[data-outfit]').forEach((btn) => {
    btn.onclick = () => {
      playClickSound();
      document.querySelectorAll('[data-outfit]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      playerConfig.outfit = btn.dataset.outfit;
    };
  });

  document.querySelectorAll('[data-hairlen]').forEach((btn) => {
    btn.onclick = () => {
      playClickSound();
      document.querySelectorAll('[data-hairlen]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      playerConfig.hairLength = btn.dataset.hairlen;
      document.getElementById('long-hair-style-group').style.display =
        playerConfig.hairLength === 'long' ? 'block' : 'none';
    };
  });

  document.querySelectorAll('[data-hairstyle]').forEach((btn) => {
    btn.onclick = () => {
      playClickSound();
      document.querySelectorAll('[data-hairstyle]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      playerConfig.hairStyle = btn.dataset.hairstyle;
    };
  });

  const colorPicker = document.getElementById('hair-color-picker');
  colorPicker.oninput = (e) => {
    playerConfig.hairColor = e.target.value;
  };
  document.querySelectorAll('[data-haircol]').forEach((btn) => {
    btn.onclick = () => {
      playClickSound();
      playerConfig.hairColor = btn.dataset.haircol;
      colorPicker.value = btn.dataset.haircol;
    };
  });

  document.getElementById('btn-enter-zoo').onclick = () => {
    playClickSound();
    playerConfig.name = createNameInput.value.trim() || '小探險家';
    document.getElementById('create-overlay').style.display = 'none';
    gameState = 'ZOO';
    updateHUD();
    showToastMessage(`🗺️ ${playerConfig.name} 領到了動物園地圖！往前穿過樹林與岩石山洞就能到達動物園囉！`);
  };

  document.getElementById('btn-look-around').onclick = toggleLookAround360;
  document.getElementById('btn-open-map').onclick = openZooMap;
  document.getElementById('btn-close-map').onclick = () => {
    playClickSound();
    document.getElementById('map-overlay').style.display = 'none';
  };
  document.getElementById('btn-open-help').onclick = () => {
    playClickSound();
    document.getElementById('help-overlay').style.display = 'flex';
  };
  document.getElementById('btn-close-help').onclick = () => {
    playClickSound();
    document.getElementById('help-overlay').style.display = 'none';
  };

  document.getElementById('volume-slider').oninput = (e) => {
    volumeLevel = parseFloat(e.target.value);
    if (volumeLevel > 0 && isMuted) {
      isMuted = false;
      document.getElementById('btn-mute').innerText = '🔊 音效開';
    }
    updateMasterVolume();
  };
  document.getElementById('btn-mute').onclick = () => {
    isMuted = !isMuted;
    document.getElementById('btn-mute').innerText = isMuted ? '🔇 已靜音' : '🔊 音效開';
    updateMasterVolume();
    if (!isMuted) playClickSound();
  };

  document.getElementById('btn-enter-zone').onclick = () => {
    if (currentAnimal) startAnimalBattle(currentAnimal);
  };
  document.getElementById('btn-use-hint').onclick = useBattleHint;
  document.getElementById('btn-next-question').onclick = advanceBattleStep;
  document.getElementById('btn-pet-animal').onclick = triggerPetAnimal;
  document.getElementById('btn-finish-pet').onclick = finishPettingAndReturn;
  document.getElementById('btn-hud-restart').onclick = restartFullGame;
  document.getElementById('btn-gameover-restart').onclick = restartFullGame;
  document.getElementById('btn-victory-restart').onclick = restartFullGame;

  const bindPad = (id, dir) => {
    const el = document.getElementById(id);
    const startMove = (e) => { e.preventDefault(); mobileMove[dir] = true; };
    const endMove = (e) => { e.preventDefault(); mobileMove[dir] = false; };
    el.addEventListener('touchstart', startMove, { passive: false });
    el.addEventListener('touchend', endMove, { passive: false });
    el.addEventListener('mousedown', startMove);
    el.addEventListener('mouseup', endMove);
    el.addEventListener('mouseleave', endMove);
  };
  bindPad('pad-up', 'up');
  bindPad('pad-down', 'down');
  bindPad('pad-left', 'left');
  bindPad('pad-right', 'right');
}