/* ============================================================================
 * 中式英语体检器 · 规则库
 * Chinglish Checker — rule base
 *
 * 每条规则描述一种"由汉语结构迁移到英语"产生的表达。
 * 字段说明：
 *   id       唯一标识
 *   cat      分类（见 CATS）
 *   sev      严重度 3=硬伤 / 2=不地道 / 1=提示
 *   title    问题名称
 *   pat      正则（引擎会自动补 g 和 d 标志）
 *   focus    需要高亮的捕获组序号，默认 0（整个匹配）
 *   guard    可选，(text, match) => boolean，返回 false 则丢弃该命中
 *   why      为什么会这样写（汉语负迁移的解释）
 *   suggest  建议说法，(m, matched) => string；可为 null
 *   auto     建议是否可机械替换（默认 true）
 *
 * 设计原则：宁可漏报，不可误报。只收高置信度的、母语者一眼能看出别扭的表达。
 * ========================================================================== */

(function (root) {
  'use strict';

  var CATS = {
    syntax:      { label: '句法结构', color: '#c2482f' },
    grammar:     { label: '语法一致', color: '#9a4a2c' },
    collocation: { label: '词语搭配', color: '#b8802a' },
    article:     { label: '冠词',     color: '#6b7f4a' },
    prep:        { label: '介词',     color: '#4a6f7c' },
    form:        { label: '词形词性', color: '#7a5a8c' },
    count:       { label: '可数性',   color: '#a05a3c' },
    redundancy:  { label: '冗余赘余', color: '#8c6a2f' },
    literal:     { label: '直译痕迹', color: '#a03e3e' },
    register:    { label: '语气套话', color: '#5f6b8a' },
    format:      { label: '格式规范', color: '#7d7d7d' }
  };

  var RULES = [

    /* ---------------- 句法结构 ---------------- */
    {
      id: 'there-have',
      cat: 'syntax', sev: 3,
      title: 'There have —— 汉语「有」字句直译',
      pat: /\bthere\s+(have|has|had)\b/gi,
      why: '汉语一个「有」管所有场景：我有一本书、桌上有本书、这里有很多人。英语把它拆成两套：have 表示「拥有」，there be 表示「存在」。学生按汉语结构逐词替换，就造出了英语里根本不存在的 there have。',
      suggest: function () { return 'there is / there are'; },
      auto: false
    },
    {
      id: 'although-but',
      cat: 'syntax', sev: 3,
      title: 'Although … but …（中式关联词成对）',
      pat: /\b(?:although|though)\b[^.!?\n]{0,150}?(\bbut\b)/gi,
      focus: 1,
      why: '汉语的「虽然…但是…」必须成对出现，少一个就不成句。英语相反：although 已经标出了让步关系，主句直接转折即可，再加 but 就成了双重连接。这是中国学生最普遍的句法错误之一。',
      suggest: function () { return ''; },
      auto: true
    },
    {
      id: 'because-so',
      cat: 'syntax', sev: 3,
      title: 'Because … , so …（因果关联词成对）',
      pat: /\bbecause\b[^.!?\n]{0,150}?,\s*(\bso\b)(?!\s+that)/gi,
      focus: 1,
      why: '和「虽然…但是」同理。汉语「因为…所以…」是固定搭配，英语 because 引导原因状语从句后，主句直接给结果，不能再用 so。要么留 because，要么把从句改成 because of / the reason is that。',
      suggest: function () { return ''; },
      auto: true
    },
    {
      id: 'i-and-x',
      cat: 'syntax', sev: 2,
      title: 'I and Tom —— 并列人称的语序与格',
      pat: /\bI\s+and\s+(he|she|they|we|you|[A-Z][a-z]+)\b/g,
      why: '汉语并列人称习惯「我」在前（我和他）。英语有两条规则：一是礼貌原则，把自己放在后面；二是作主语时第一人称必须用主格 I，不能因为放到后面就变 me。',
      suggest: function (m) {
        var other = m[1];
        return other.charAt(0).toUpperCase() + other.slice(1) + ' and I';
      },
      auto: true
    },
    {
      id: 'modal-to',
      cat: 'syntax', sev: 3,
      title: '情态动词后面加了 to',
      pat: /\b(can|could|must|should|may|might|will|would|shall)\s+to\s+([a-z]+)\b/gi,
      guard: function (text, m) {
        return !/\b(the|his|her|its|my|your|our|their|a|an)\s+$/i.test(
          text.slice(Math.max(0, m.index - 12), m.index)
        );
      },
      why: '情态动词后面直接跟动词原形，中间不能插 to。汉语「能够去」「必须去」里「去」是一个独立的动词，学生容易把 to 误当成那个「去」。',
      suggest: function (m) { return m[1] + ' ' + m[2]; },
      auto: true
    },
    {
      id: 'i-think-not',
      cat: 'syntax', sev: 2,
      title: 'I think … not —— 否定没有前移',
      pat: /\bI\s+think\s+(?:that\s+)?not\b/gi,
      why: '英语有一个特殊现象叫「否定前移」：说「我认为他不来」不是 I think he won\'t come，而是 I don\'t think he will come——否定要提到主句。汉语没有这个规则，所以学生会按顺序排出 I think not。',
      suggest: function () { return 'I don\'t think so'; },
      auto: true
    },
    {
      id: 'how-to-say',
      cat: 'syntax', sev: 2,
      title: 'How to say —— 疑问句没有倒装',
      pat: /\bhow\s+to\s+(say|spell|pronounce|read|write)\b/gi,
      why: '汉语「怎么说」是「疑问词 + 动词」直接拼接，不需要助动词。英语的疑问句必须有助动词倒装（How do you say…）。注意 How to say 只在不作独立问句时才成立，比如 I don\'t know how to say it。',
      suggest: function (m) { return 'how do you ' + m[1]; },
      auto: true
    },
    {
      id: 'what-meaning',
      cat: 'syntax', sev: 2,
      title: 'What\'s your meaning —— 「你什么意思」直译',
      pat: /\bwhat(?:'s|\s+is)\s+your\s+meaning\b/gi,
      why: '汉语「你的意思是什么」是名词性表达，英语对应的是动词 mean 的疑问句：What do you mean? 用 meaning 说人「什么意思」在英语里很不自然。',
      suggest: function () { return 'What do you mean?'; },
      auto: true
    },

    /* ---------------- 语法一致 ---------------- */
    {
      id: 'am-agree',
      cat: 'grammar', sev: 3,
      title: 'I am agree —— agree 不是形容词',
      pat: /\b(I|we)\s+(am|is|are)\s+(agree|disagree)\b/gi,
      why: 'agree 是动词，不是形容词，不能跟在 be 后面作表语。学生常把它和 afraid / sure / interested 这类「be + 形容词」的结构搞混。汉语「我同意」只有动词，本来就没有 be。',
      suggest: function (m) { return m[1] + ' ' + m[3]; },
      auto: true
    },
    {
      id: 'people-is',
      cat: 'grammar', sev: 3,
      title: 'People is —— people 本身就是复数',
      pat: /\bpeople\s+(is|was|has)\b/gi,
      why: 'people 作「人们」讲时是 person 的复数形式，本身就表示复数，谓语要用 are / were / have。汉语名词没有单复数形态，看不出这层信息。',
      suggest: function (m) {
        var map = { is: 'are', was: 'were', has: 'have' };
        return 'people ' + map[m[1].toLowerCase()];
      },
      auto: true
    },
    {
      id: 'he-dont',
      cat: 'grammar', sev: 3,
      title: '第三人称单数用了 don\'t',
      pat: /\b(he|she|it)\s+(don't|do\s+not)\b/gi,
      why: '一般现在时里，第三人称单数的否定要用 doesn\'t。汉语动词不随人称变化（他去、我去、你去都是「去」），所以这个 -s 最容易漏。',
      suggest: function (m) { return m[1] + ' doesn\'t'; },
      auto: true
    },
    {
      id: 'everyone-are',
      cat: 'grammar', sev: 2,
      title: 'Everyone are —— 形式上是单数',
      pat: /\b(everyone|everybody|someone|somebody|nobody|anyone|each\s+of\s+(?:us|them|you))\s+(are|were|have)\b/gi,
      why: 'everyone / everybody 意思上是「所有人」，但语法形式是单数，谓语必须用 is / was / has。英语在这里「形式压倒意义」，和汉语凭语义判断的习惯相反。',
      suggest: function (m) {
        var map = { are: 'is', were: 'was', have: 'has' };
        return m[1] + ' ' + map[m[2].toLowerCase()];
      },
      auto: true
    },
    {
      id: 'one-of-singular',
      cat: 'grammar', sev: 2,
      title: 'one of my friend —— 后面要接复数',
      pat: /\bone\s+of\s+(my|the|his|her|our|their)\s+((?:best|closest|favorite|favourite|oldest|youngest|good)\s+)?(friend|classmate|teacher|student|book|hobby|sister|brother|cousin|neighbor|neighbour|colleague)\b/gi,
      why: 'one of 表示「其中之一」，后面的集合必须是复数——因为你是从这个复数集合里挑出一个。汉语「我的一个朋友」看不出集合的大小，学生就照单数写了。',
      suggest: function (m) {
        var n = m[3].toLowerCase();
        var pl = /y$/.test(n) ? n.slice(0, -1) + 'ies'
               : /(ch|sh|s|x)$/.test(n) ? n + 'es'
               : n + 's';
        return 'one of ' + m[1] + ' ' + (m[2] || '') + pl;
      },
      auto: true
    },
    {
      id: 'more-better',
      cat: 'grammar', sev: 2,
      title: 'more better —— 双重比较级',
      pat: /\b(more|most)\s+(better|best|easier|easiest|bigger|biggest|faster|fastest|cheaper|cheapest|worse|worst|happier|happiest|younger|older|taller|smaller|nicer|greater|earlier)\b/gi,
      why: '比较级只能有一种标记方式：要么加 -er，要么在前面加 more，不能两个一起用。汉语「更好」只有「更」一个标记，学生翻译时会同时保留 more 和 -er。',
      suggest: function (m) { return m[2]; },
      auto: true
    },
    {
      id: 'yesterday-tense',
      cat: 'grammar', sev: 3,
      title: 'Yesterday I go —— 时间词对了，动词没变',
      pat: /\byesterday\s+(I|we|he|she|they|you)\s+(go|come|have|do|eat|see|buy|take|play|visit|is|are|am)\b/gi,
      why: '汉语靠时间副词（昨天）表达时间，动词本身不变形；英语必须同时改变动词形态。学生写了 yesterday 却忘了改动词，这是最典型的时态漏标。',
      suggest: function (m) {
        var map = {
          go: 'went', come: 'came', have: 'had', do: 'did', eat: 'ate', see: 'saw',
          buy: 'bought', take: 'took', play: 'played', visit: 'visited',
          is: 'was', are: 'were', am: 'was'
        };
        var v = m[2].toLowerCase();
        /* 保留句首原词的写法（Yesterday / yesterday） */
        var lead = m[0].split(/\s+/)[0];
        return lead + ' ' + m[1] + ' ' + (map[v] || v);
      },
      auto: true
    },
    {
      id: 'will-be-verb',
      cat: 'grammar', sev: 3,
      title: 'will be go —— 将来时多了一个 be',
      pat: /\bwill\s+be\s+(go|come|eat|see|do|have|study|play|watch|read|leave|arrive)\b/gi,
      why: 'will 后面直接跟动词原形。学生记住了「将来时是 will be」，于是把 be 硬塞进去——其实 be 只用于 will be + 形容词/名词（will be happy / will be a doctor）。',
      suggest: function (m) { return 'will ' + m[1]; },
      auto: true
    },

    /* ---------------- 词语搭配 ---------------- */
    {
      id: 'very-verb',
      cat: 'collocation', sev: 3,
      title: 'very like —— very 不能修饰动词',
      pat: /\bvery\s+(like|love|enjoy|hate|hope|want|need|thank|agree|prefer|appreciate|support|miss|wish)\b/gi,
      why: 'very 只能修饰形容词和副词，不能修饰动词。汉语的「很」却是万能的：很喜欢、很想去、很感谢。英语里修饰动词要用 really / very much / a lot。',
      suggest: function (m) { return 'really ' + m[1]; },
      auto: true
    },
    {
      id: 'open-device',
      cat: 'collocation', sev: 3,
      title: 'open the light —— 「开」的万能化',
      pat: /\b(open|close|shut)\s+(the\s+)?(light|lights|lamp|TV|television|air\s?conditioner|AC|computer|radio|fan|phone|screen|projector)\b/gi,
      why: '汉语的「开/关」是万能动词，什么都能开、什么都能关。英语按对象分工：电器用 turn on / turn off，门窗、书本、盒子才用 open / close。',
      suggest: function (m) {
        var verb = /^open$/i.test(m[1]) ? 'turn on' : 'turn off';
        return verb + ' ' + (m[2] || 'the ') + m[3];
      },
      auto: true
    },
    {
      id: 'close-window-way',
      cat: 'collocation', sev: 2,
      title: 'turn off the window —— 反过来的错',
      pat: /\bturn\s+(on|off)\s+the\s+(window|door|book|box|bag|eyes|mouth)\b/gi,
      why: '这是上一条的镜像错误：门窗、书本这类实物要用 open / close，turn on / turn off 只用于有开关的电器。',
      suggest: function (m) {
        return (/^on$/i.test(m[1]) ? 'open' : 'close') + ' the ' + m[2];
      },
      auto: true
    },
    {
      id: 'play-computer',
      cat: 'collocation', sev: 2,
      title: 'play computer / play phone —— 「玩电脑」',
      pat: /\bplay\s+(computer|phone|mobile\s?phone|cellphone|cell\s?phone|iphone|ipad|wechat)\b(?!\s+games?\b)/gi,
      why: '汉语「玩电脑」「玩手机」里「玩」的宾语是设备本身。英语 play 的宾语必须是游戏、乐器、球类这些有玩法的东西；用设备要说 use the computer / play games on the phone。',
      suggest: function (m) {
        var w = m[1].toLowerCase();
        var isGame = /computer|ipad/.test(w);
        return isGame ? 'play computer games' : 'use the phone';
      },
      auto: true
    },
    {
      id: 'eat-medicine',
      cat: 'collocation', sev: 3,
      title: 'eat medicine —— 「吃药」不是 eat',
      pat: /\b(eat|drink)\s+(the\s+)?(medicine|pill|pills|drugs?)\b/gi,
      why: '汉语「吃」可以带药、带饭、带水果；英语 eat 专指咀嚼吞咽食物，服药固定用 take medicine。这是高频固定搭配，没有道理可讲，只能记。',
      suggest: function (m) { return 'take ' + (m[2] || '') + m[3]; },
      auto: true
    },
    {
      id: 'borrow-me',
      cat: 'collocation', sev: 3,
      title: 'borrow me —— 「借」是一个字，英语是两个词',
      pat: /\bborrow\s+(me|him|her|us|them)\b/gi,
      why: '汉语一个「借」双向通用：我借你一本书（借出）、我借你一本书（借入）。英语必须区分方向：borrow 是借入（borrow sth from sb），lend 是借出（lend sb sth）。',
      suggest: function (m) { return 'lend ' + m[1]; },
      auto: true
    },
    {
      id: 'say-me',
      cat: 'collocation', sev: 2,
      title: 'say me —— say 和 tell 的分工',
      pat: /\bsay\s+(me|him|her|us|them)\b/gi,
      why: 'say 后面接说话的内容（say something），tell 后面接听话的人（tell sb sth）。汉语「告诉我」的「告诉」和「说」学生分不清，就写成了 say me。',
      suggest: function (m) { return 'tell ' + m[1]; },
      auto: true
    },
    {
      id: 'discuss-about',
      cat: 'collocation', sev: 2,
      title: 'discuss about —— 及物动词多加了介词',
      pat: /\bdiscuss(ed|es|ing)?\s+about\b/gi,
      why: 'discuss 是及物动词，直接接讨论的对象：discuss the plan。汉语「讨论关于…的问题」带了个「关于」，学生就补了个 about。',
      suggest: function (m) { return 'discuss' + (m[1] || ''); },
      auto: true
    },
    {
      id: 'contact-with',
      cat: 'collocation', sev: 2,
      title: 'contact with —— 动词不能带介词',
      pat: /\bcontact\s+with\b/gi,
      guard: function (text, m) {
        return !/\bin\s+$/i.test(text.slice(Math.max(0, m.index - 8), m.index));
      },
      why: 'contact 作动词时及物：contact me / contact the school。带 with 的是名词短语 in contact with。汉语「和…联系」里的「和」被直接翻成了 with。',
      suggest: function () { return 'contact'; },
      auto: true
    },
    {
      id: 'marry-with',
      cat: 'collocation', sev: 2,
      title: 'marry with —— 「和…结婚」',
      pat: /\b(marry|married|marries|marrying)\s+with\b/gi,
      why: '英语 marry 直接接宾语（marry sb），或者用 be married to sb。with 在这里是错的——汉语「和…结婚」的「和」误导了学生。',
      suggest: function (m) {
        return /^marri(ed|es|ing)/i.test(m[1]) ? 'married to' : 'marry';
      },
      auto: true
    },
    {
      id: 'return-back',
      cat: 'collocation', sev: 2,
      title: 'return back —— 「返回」的 back 是多余的',
      pat: /\breturn(s|ed|ing)?\s+back\b/gi,
      why: 'return 本身就包含「回」的意思，再加 back 就重复了。汉语「返回」是两个字，学生按字面把两个都翻了出来。',
      suggest: function (m) { return 'return' + (m[1] || ''); },
      auto: true
    },
    {
      id: 'repeat-again',
      cat: 'collocation', sev: 2,
      title: 'repeat again —— again 是多余的',
      pat: /\brepeat(s|ed|ing)?\s+(?:it\s+)?again\b/gi,
      why: 'repeat 的词义里已经有「再一次」，加 again 属于语义重复。汉语「再重复一遍」自然，英语 repeat again 就啰嗦了。',
      suggest: function (m) { return 'repeat' + (m[1] || ''); },
      auto: true
    },
    {
      id: 'enter-into',
      cat: 'collocation', sev: 2,
      title: 'enter into the room —— 进入地点时 enter 及物',
      pat: /\benter(s|ed|ing)?\s+into\s+((?:the|a|an)\s+)?(room|classroom|house|office|building|car|hall|library)\b/gi,
      why: 'enter 表示「走进某个空间」时是及物动词，直接接地点。enter into 只用于抽象的「缔结、开始参与」，比如 enter into an agreement。',
      suggest: function (m) { return 'enter' + (m[1] || '') + ' ' + (m[2] || '') + m[3]; },
      auto: true
    },
    {
      id: 'play-instrument',
      cat: 'collocation', sev: 2,
      title: 'play piano —— 乐器前要加 the',
      pat: /\bplay\s+(?!the\b)(piano|violin|guitar|drums?|flute|cello|saxophone|erhu|pipa|trumpet)\b/gi,
      why: '英语里演奏乐器要加定冠词：play the piano。而打球、下棋不加冠词：play basketball / play chess。这两条正好相反，中国学生常在同一个句子里把它们互串。',
      suggest: function (m) { return 'play the ' + m[1]; },
      auto: true
    },
    {
      id: 'play-sport',
      cat: 'collocation', sev: 2,
      title: 'play the basketball —— 球类前不加 the',
      pat: /\bplay\s+the\s+(basketball|football|soccer|tennis|badminton|volleyball|ping-?pong|baseball|chess|cards)\b/gi,
      why: '球类、棋类、牌类前面不加冠词；乐器前面必须加 the。汉语「打篮球」「弹钢琴」都没有冠词，所以学生两头都容易错。',
      suggest: function (m) { return 'play ' + m[1]; },
      auto: true
    },
    {
      id: 'go-to-place',
      cat: 'collocation', sev: 2,
      title: 'go to park —— 具体场所要加 the',
      pat: /\bgo\s+to\s+(park|library|supermarket|cinema|movie\s+theater|zoo|museum|bank|station|airport|restaurant|gym|bookstore|mall|market|theater)\b/gi,
      why: '去到某个具体场所要加定冠词 the（go to the park），因为指的是那个大家都知道的特定地点。汉语「去公园」的光杆名词看不出这层信息。注意 go to school / bed / work 又是不加 the 的固定搭配。',
      suggest: function (m) { return 'go to the ' + m[1]; },
      auto: true
    },

    /* ---------------- 冠词 ---------------- */
    {
      id: 'the-country',
      cat: 'article', sev: 1,
      title: 'the China —— 国家名前一般不加 the',
      pat: /\bthe\s+(China|Japan|America|England|Germany|France|India|Canada|Australia|Italy|Spain|Korea|Brazil|Russia|Thailand|Singapore)\b/g,
      why: '单个专有名词构成的国家名不加冠词。只有含有普通名词的国名才加，比如 the United States、the United Kingdom、the Netherlands。汉语没有冠词，学生往往会滥用 the。',
      suggest: function (m) { return m[1]; },
      auto: true
    },
    {
      id: 'go-to-the',
      cat: 'article', sev: 1,
      title: 'go to the school —— 固定搭配里没有 the',
      pat: /\bgo\s+to\s+the\s+(school|bed|work|class|college|university|church)\b/gi,
      why: 'go to school / go to bed / go to work 表示的是「去上学／睡觉／上班」这类活动，不是指那栋建筑，所以不加 the。加了 the 就变成了「去那所学校」，意思完全不同。',
      suggest: function (m) { return 'go to ' + m[1]; },
      auto: true
    },
    {
      id: 'i-am-a-job',
      cat: 'article', sev: 3,
      title: 'I am student —— 可数名词不能裸奔',
      pat: /\bI\s+am\s+(student|teacher|doctor|nurse|engineer|worker|farmer|driver|writer|singer|pilot|volunteer)\b/gi,
      why: '可数名词单数前面必须有冠词或其他限定词。汉语「我是学生」里「学生」就是个光杆名词，学生直接搬进英语就丢了 a。',
      suggest: function (m) { return 'I am a ' + m[1]; },
      auto: true
    },
    {
      id: 'a-chinese',
      cat: 'article', sev: 2,
      title: 'I am a Chinese —— 表语位置不用冠词',
      pat: /\b(I|he|she|we|they)\s+(am|is|are)\s+(?:a|an)\s+(Chinese|Japanese|American|English|French|Korean|German)\b(?!\s+[A-Za-z])/gi,
      why: '表示国籍时，形容词性质的用法不带冠词：I am Chinese。要加冠词就得说成 a Chinese student / a Chinese person。汉语「我是中国人」里的「中国人」在这里是形容词性的。',
      suggest: function (m) { return m[1] + ' ' + m[2] + ' ' + m[3]; },
      auto: true
    },

    /* ---------------- 介词 ---------------- */
    {
      id: 'in-weekend',
      cat: 'prep', sev: 2,
      title: 'in the weekend —— 时间介词用错',
      pat: /\bin\s+(the\s+)?weekend\b/gi,
      why: '具体到某一天（包括周末）用 on，所以是 on the weekend（美式）或 at the weekend（英式）。in 只用于月份、年份、季节这类较长的时间段。汉语「在周末」的「在」什么都能搭，学生统一翻成了 in。',
      suggest: function () { return 'on the weekend'; },
      auto: true
    },
    {
      id: 'on-the-morning',
      cat: 'prep', sev: 2,
      title: 'on the morning —— 时段用 in',
      pat: /\bon\s+the\s+(morning|afternoon|evening)\b(?!\s+of)/gi,
      why: '一天中的时段用 in the morning / afternoon / evening；只有当后面接具体日期时，才用 on the morning of May 1st。区别在于前者是「泛指的时段」，后者是「特定某天的早上」。',
      suggest: function (m) { return 'in the ' + m[1]; },
      auto: true
    },
    {
      id: 'in-last',
      cat: 'prep', sev: 2,
      title: 'in last year —— 时间副词前面不加介词',
      pat: /\bin\s+(last|next)\s+(year|month|week|summer|winter|spring|autumn|fall|term|semester)\b/gi,
      why: 'last year / next week 本身是副词短语，可以直接作状语，前面不加任何介词。汉语「在去年」带了个「在」，学生就硬加了个 in。',
      suggest: function (m) { return m[1] + ' ' + m[2]; },
      auto: true
    },
    {
      id: 'arrive-to',
      cat: 'prep', sev: 3,
      title: 'arrive to —— arrive 的介词搭配',
      pat: /\barriv(e|es|ed|ing)\s+to\s+(school|home|here|there|the\s+station|the\s+airport|the\s+park|the\s+city|Beijing|Shanghai)\b/gi,
      why: 'arrive 是不及物动词：到达小地点用 arrive at，到达城市/国家用 arrive in。home / here / there 是副词，前面什么介词都不加，直接 arrive home。汉语「到达」不需要介词，学生容易凭感觉补一个 to。',
      suggest: function (m) {
        var place = m[2];
        if (/^(home|here|there)$/i.test(place)) return 'arrive' + m[1] + ' ' + place;
        if (/^(Beijing|Shanghai)$/i.test(place)) return 'arrive' + m[1] + ' in ' + place;
        return 'arrive' + m[1] + ' at ' + place;
      },
      auto: true
    },
    {
      id: 'interested-about',
      cat: 'prep', sev: 2,
      title: 'interested about —— 固定搭配是 in',
      pat: /\binterested\s+(about|on|for)\b/gi,
      why: '固定搭配是 be interested in sth。汉语「对…感兴趣」的「对」有很多英语对应词（to / about / for），学生往往随手挑一个，唯独不是 in。',
      suggest: function () { return 'interested in'; },
      auto: true
    },
    {
      id: 'depend-of',
      cat: 'prep', sev: 2,
      title: 'depend of —— 固定搭配是 on',
      pat: /\bdepend(s|ed|ing)?\s+of\b/gi,
      why: 'depend on 是固定搭配。汉语「取决于」的「于」在很多英语表达里对应 of（think of、consist of），学生做了错误类推。',
      suggest: function (m) { return 'depend' + (m[1] || '') + ' on'; },
      auto: true
    },
    {
      id: 'good-at',
      cat: 'prep', sev: 2,
      title: 'good in English —— 擅长用 at',
      pat: /\bgood\s+in\s+(English|math|maths|Chinese|science|history|sports|singing|dancing|writing|speaking|cooking|drawing)\b/gi,
      why: '表示「擅长」用 be good at。学生写「我英语好」时容易说 good in English，因为受到了「在…方面」这个汉语结构的影响。',
      suggest: function (m) { return 'good at ' + m[1]; },
      auto: true
    },
    {
      id: 'according-to-me',
      cat: 'prep', sev: 2,
      title: 'according to me —— 不能指自己',
      pat: /\baccording\s+to\s+me\b/gi,
      why: 'according to 后面只能跟第三方来源（according to the report / according to him），不能用来引出自己的观点。表达「我认为」要用 in my opinion / as far as I\'m concerned。汉语「据我…」可以直接说自己，英语不行。',
      suggest: function () { return 'in my opinion'; },
      auto: true
    },

    /* ---------------- 词形词性 ---------------- */
    {
      id: 'boring-bored',
      cat: 'form', sev: 2,
      title: 'I am boring —— 想说「无聊」却说成「无趣」',
      pat: /\b(I|he|she|we|they|you)\s+(?:am|is|are|was|were|feel|feels|felt)\s+(?:very\s+|so\s+|really\s+|quite\s+|a\s+bit\s+)?(boring|interesting|exciting|tiring|surprising|confusing|relaxing|embarrassing)\b/gi,
      why: '英语的 -ing 形容词表示「让人…的」（描述事物），-ed 形容词表示「感到…的」（描述人）。I am boring 语法没错，但意思是「我是个无趣的人」；想说「我觉得无聊」要用 I am bored。汉语「我很无聊」没有这层区分。',
      suggest: function (m) {
        var map = {
          boring: 'bored', interesting: 'interested', exciting: 'excited',
          tiring: 'tired', surprising: 'surprised', confusing: 'confused',
          relaxing: 'relaxed', embarrassing: 'embarrassed'
        };
        var adv = m[2] || '';
        return m[1] + ' ' + (m[3] || '') + ' ' + adv + map[m[4].toLowerCase()];
      },
      auto: false
    },
    {
      id: 'verb-good',
      cat: 'form', sev: 2,
      title: 'speak good —— 修饰动词要用副词',
      pat: /\b(speak|speaks|speaking|spoke|write|writes|writing|wrote|work|works|working|worked|study|studies|studying|studied|drive|drives|driving|drove|sing|sings|singing|dance|dances|dancing|cook|cooks|cooking)\s+(?:[A-Za-z]+\s+){0,1}(?:very\s+|so\s+|really\s+|quite\s+)?(good)\b(?!\s+[A-Za-z])/gi,
      focus: 2,
      why: 'good 是形容词，只能修饰名词；修饰动词要用副词 well。汉语「说得好」的「好」没有词形变化，学生看不出这里需要副词。',
      suggest: function () { return 'well'; },
      auto: true
    },
    {
      id: 'i-very-adj',
      cat: 'form', sev: 3,
      title: 'I very happy —— 形容词不能单独作谓语',
      pat: /\b(I|we|they|you|he|she)\s+very\s+(happy|sad|tired|angry|busy|hungry|glad|excited|surprised|worried|nervous|lonely|proud|afraid)\b/gi,
      why: '汉语形容词可以直接作谓语（我很高兴），不需要系动词。英语的形容词必须靠 be 连接，否则句子缺谓语——这是中国学生最基础的句子结构错误之一。',
      suggest: function (m) {
        var be = { I: 'am', we: 'are', they: 'are', you: 'are', he: 'is', she: 'is' };
        return m[1] + ' ' + be[m[1].toLowerCase()] + ' very ' + m[2];
      },
      auto: true
    },
    {
      id: 'very-much-thanks',
      cat: 'form', sev: 1,
      title: 'very much thanks —— 「非常感谢」逐字翻',
      pat: /\bvery\s+much\s+thanks\b/gi,
      why: '英语不这么搭配。感谢程度用 thanks a lot / many thanks / thank you very much，三个词不能这样拼在一起。',
      suggest: function () { return 'thanks a lot'; },
      auto: true
    },

    /* ---------------- 可数性 ---------------- */
    {
      id: 'uncountable-plural',
      cat: 'count', sev: 2,
      title: 'advices —— 不可数名词加了复数',
      pat: /\b(informations|advices|equipments|furnitures|homeworks|knowledges|luggages|baggages|breads|moneys|musics|feedbacks|traffics)\b/gi,
      why: '汉语里「信息、建议、设备、家具」都是可数的，所以学生很自然地加 -s。但英语里这些是物质名词／抽象名词，不可数，要用 a piece of advice、much information、a lot of equipment。',
      suggest: function (m) {
        var map = {
          informations: 'information', advices: 'advice', equipments: 'equipment',
          furnitures: 'furniture', homeworks: 'homework', knowledges: 'knowledge',
          luggages: 'luggage', baggages: 'baggage', breads: 'bread',
          moneys: 'money', musics: 'music', feedbacks: 'feedback', traffics: 'traffic'
        };
        return map[m[1].toLowerCase()] || m[1];
      },
      auto: true
    },
    {
      id: 'many-uncountable',
      cat: 'count', sev: 2,
      title: 'many money —— many 只能修饰可数名词',
      pat: /\bmany\s+(money|information|homework|advice|news|equipment|furniture|time|water|food|traffic|knowledge|bread|work)\b/gi,
      why: 'many 修饰可数名词复数，much 修饰不可数名词。汉语「很多钱」「很多时间」里的「很多」不区分，学生统一用 many。',
      suggest: function (m) { return 'much ' + m[1]; },
      auto: true
    },
    {
      id: 'how-many-uncountable',
      cat: 'count', sev: 2,
      title: 'how many money —— 同上',
      pat: /\bhow\s+many\s+(money|time|homework|information|water|food|traffic)\b/gi,
      why: '不可数名词提问用 how much（how much money / how much time）。',
      suggest: function (m) { return 'how much ' + m[1]; },
      auto: true
    },
    {
      id: 'much-countable',
      cat: 'count', sev: 2,
      title: 'much people —— much 只能修饰不可数名词',
      pat: /\bmuch\s+(people|students|books|cars|friends|things|places|teachers|children|pens)\b/gi,
      why: 'much 只跟不可数名词，可数名词复数要用 many。这条和上一条是同一组规则的正反面。',
      suggest: function (m) { return 'many ' + m[1]; },
      auto: true
    },

    /* ---------------- 冗余赘余 ---------------- */
    {
      id: 'very-absolute',
      cat: 'redundancy', sev: 1,
      title: 'very perfect —— 绝对形容词不需要 very',
      pat: /\bvery\s+(perfect|unique|impossible|favorite|favourite|dead|universal|entire|complete|absolute|essential)\b/gi,
      why: '这些词的词义本身已经包含「到顶了」，没有程度梯度，加 very 属于语义重复。就像汉语不会说「非常独一无二」。',
      suggest: function (m) { return m[1]; },
      auto: true
    },
    {
      id: 'together-redundant',
      cat: 'redundancy', sev: 1,
      title: 'with my friends together —— together 多余',
      pat: /\bwith\s+(?:my|his|her|our|their|some|a)\s+(?:friends?|classmates?|parents|family|teachers?)\s+together\b/gi,
      why: 'with 已经表达了「和…一起」，再加 together 就重复了。汉语「和朋友一起」的「一起」是必须的，英语里由 with 一个词承担。',
      suggest: function (m) { return m[0].replace(/\s+together$/i, ''); },
      auto: true
    },

    /* ---------------- 直译痕迹 ---------------- */
    {
      id: 'teacher-address',
      cat: 'literal', sev: 2,
      title: 'Dear teacher —— teacher 不能当称呼语',
      pat: /\b(good\s+morning|good\s+afternoon|good\s+evening|hello|hi|dear)\s*,?\s*teacher\b/gi,
      why: '英语里 teacher 是职业名称，不是称呼语。你不会对老师说 Teacher，就像不会叫医生 Doctor 一样——要用 Mr. / Ms. / Mrs. + 姓，或者干脆省略。汉语「老师」既是职业也是称呼，这个差别很容易被忽略。',
      suggest: null,
      instead: 'Good morning, Mr. Li! / Good morning, Ms. Wang!',
      auto: false
    },
    {
      id: 'teacher-surname',
      cat: 'literal', sev: 2,
      title: 'Teacher Li —— 称呼语用错了',
      pat: /\bteacher\s+(Wang|Li|Zhang|Liu|Chen|Yang|Huang|Zhao|Wu|Zhou|Xu|Sun|Ma|Zhu|Hu|Guo|He|Gao|Lin|Luo|Zheng|Liang|Xie|Song|Tang|Han|Cao|Deng|Peng|Jiang|Shen|Yu|Lu|Su|Wei|Ding|Fang|Shi|Yao|Tan|Zou|Jin|Bai|Cui|Kong|Qiu|Qin|Gu|Hou|Shao|Meng|Long|Wan|Qian|Yin)\b/gi,
      why: '英语的称谓系统是 Mr. / Ms. / Mrs. / Dr. + 姓，没有「Teacher + 姓」这种说法。汉语的「王老师」直译过来就是 Teacher Wang，但母语者听不懂这个称呼。',
      suggest: function (m) { return 'Mr./Ms. ' + m[1]; },
      auto: false
    },
    {
      id: 'english-poor',
      cat: 'literal', sev: 1,
      title: 'My English is poor —— 中式自谦',
      pat: /\bmy\s+english\s+is\s+(very\s+|so\s+|too\s+)?(poor|bad|terrible|weak)\b/gi,
      why: '汉语里「我英语不好」是标准的谦虚开场白，但在英语语境中直接否定自己的能力会让人觉得不自信。更自然的说法是 I\'m still working on my English / My English isn\'t great yet。',
      suggest: function () { return 'I\'m still working on my English'; },
      auto: false
    },

    /* ---------------- 语气套话 ---------------- */
    {
      id: 'in-a-word',
      cat: 'register', sev: 1,
      title: 'In a word —— 「总之」的直译',
      pat: /\bin\s+a\s+word\b/gi,
      why: '汉语「一句话／总之」常被译成 in a word，但英语母语者几乎不这么说，而且 in a word 后面通常只接一个词。表示总结要用 in short / to sum up / all in all。',
      suggest: function () { return 'In short'; },
      auto: true
    },
    {
      id: 'as-we-all-know',
      cat: 'register', sev: 1,
      title: 'As we all know —— 模板腔',
      pat: /\bas\s+we\s+all\s+know\b/gi,
      why: '这句话本身没错，但在中国学生的作文里出现频率高得反常，已经成了阅卷老师眼里的「模板句」。如果后面接的并不是公认常识，反而会显得空。可以换成更具体的引入方式。',
      suggest: null,
      auto: false
    },
    {
      id: 'with-development',
      cat: 'register', sev: 1,
      title: 'With the development of —— 万能开头',
      pat: /\bwith\s+the\s+(?:rapid\s+|fast\s+)?development\s+of\b/gi,
      why: '这是最典型的作文模板开头，几乎每篇都能套。问题不在语法，而在于它让文章显得空泛。换成具体的时间、数字或现象，说服力会强得多。',
      suggest: null,
      auto: false
    },
    {
      id: 'last-but-not-least',
      cat: 'register', sev: 1,
      title: 'Last but not least —— 用滥了',
      pat: /\blast\s+but\s+not\s+least\b/gi,
      why: '这个短语本身完全正确，问题只在于过度使用。母语者写正式文章时会用它，但学生作文里几乎每篇都有，读起来就像模板。',
      suggest: null,
      auto: false
    },

    /* ---------------- 格式规范 ---------------- */
    {
      id: 'cn-punct',
      cat: 'format', sev: 2,
      title: '混入了中文全角标点',
      pat: /[，。！？；：、“”‘’（）【】《》〈〉…·～]/g,
      why: '中文标点是全角字符，在英文排版里会显得突兀，也会让 Word 字数统计和排版出问题。英文要用半角的 , . ! ? ; : " ( )，并且后面跟一个空格。',
      suggest: function (m) {
        var map = {
          '，': ', ', '。': '. ', '！': '! ', '？': '? ', '；': '; ', '：': ': ',
          '、': ', ', '“': '"', '”': '"', '‘': "'", '’': "'",
          '（': ' (', '）': ') ', '【': '[', '】': ']',
          '《': '"', '》': '"', '〈': '"', '〉': '"', '…': '...', '·': '·', '～': '~'
        };
        return map[m[0]] !== undefined ? map[m[0]] : m[0];
      },
      auto: true
    },
    {
      id: 'cn-chars',
      cat: 'format', sev: 1,
      title: '英文里混入了汉字',
      pat: /[\u4e00-\u9fff]+/g,
      why: '英文作文里出现汉字，通常是打字时没有切换输入法，或者某个词想不起来直接写了中文。除了专有名词（人名、地名）外都应该改成英文。',
      suggest: null,
      auto: false
    }
  ];

  root.CHINGLISH_RULES = RULES;
  root.CHINGLISH_CATS = CATS;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { RULES: RULES, CATS: CATS };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
