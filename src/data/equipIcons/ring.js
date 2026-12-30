// 装備アイコンの絵：指輪（16×16。属性6つ × 15個）
// 並びはレア度ごとに3つずつ：コモン×3、レア×3、エピック×3、レジェンダリー×3、ユニーク×3
// 文字の意味と色、どの装備がどの絵になるかは src/data/equipIcons.js
export default {
  fire: [
    // 火1 銅の指輪（コモン）
    ['................', '................', '................', '....NNeeeeNN....', '...NyeNNNNeeN...', '..NyN......NeN..', '..Ne........eN..', '..Ne........eN..',
      '..Ne........eN..', '..NeN......NeN..', '...NeeNNNNeeN...', '....NNeeeeNN....', '................', '................', '................', '................'],
    // 火2 火打ちの輪（コモン）
    ['................', '................', '................', '................', '....zzzzzzzz....', '..zzSSSSSSSSzz..', '.zSSzzzzzzzzSSz.', '.zSz........zSz.',
      '.zSSz......zSSz.', '.zsSSzzzzzzSSSz.', '..zsSSSeeSSSSz..', '...zzSSyySSzz...', '.....zzzzzz.....', '................', '................', '................'],
    // 火3 炭の指輪（コモン）
    ['................', '................', '................', '...TTTTTTTTTT...', '..TzzzezzzzzzT..', '.TzzTTTTTTTTzeT.', '.TeT........TzT.', '.TzT........TzT.',
      '.TzT........TeT.', '.TzzTTTTTTTTzzT.', '..TzzzzzyezzzT..', '...TTTTTTTTTT...', '................', '................', '................', '................'],
    // 火4 炎石の指輪（レア）
    ['.........o......', '........olo.....', '.......olmo.....', '.....olyymo.....', '....olyyyymo....', '....omywwydo....', '....omyyyydo....', '....YommddoY....',
      '...YwyooooyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 火5 溶岩の指輪（レア）
    ['................', '................', '.....TT...TT....', '...TTzzTTTzzTT..', '..TzzezzzzzyzzT.', '.TzeyTTTTTTTzezT', '.TzeT.......TzeT', '.TzzT.......TyzT',
      '.TezT.......TezT', '.TzyT.......TzzT', '.TzzeTTTTTTTezzT', '..TzzzeyzzzezzT.', '...TTTzzzzzTTT..', '......TTTTT.....', '................', '................'],
    // 火6 火蜥蜴の指輪（レア）
    ['................', '.....oooooo.....', '..ooommymmmoo...', '.olmmoooooymmo..', '.owmo.....oommoo', '.ommo.......omyo', '..oo........ommo', '.o..........omo.',
      'omo.........omo.', 'omo........oymo.', '.omo.......ommoo', '.oymoo...ooymo.o', '..ommmooommmo...', '...oommymmoo....', '....o.ooo.o.....', '................'],
    // 火7 太陽の指輪（エピック）
    ['.......yy.......', '..y....yy....y..', '...y.eeeeee.y...', '....eyyyyyye....', '...eyywwwwyye...', 'yy.eyywwwwyye.yy', '...eyyyyyyyye...', '....eyyyyyye....',
      '...y.eeeeee.y...', '..yYyyYYYYyyYy..', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 火8 竜爪の指輪（エピック）
    ['....s......s....', '...sS.eeee.Ss...', '..sS.eyyyye.Ss..', '.sSz.eywwye.zSs.', '.sSz.eyyyye.zSs.', '.sSz.eyyyye.zSs.', '..sSz.eeee.zSs..', '..sSSzzzzzzSSs..',
      '...ssSSSSSSss...', '...zzzzzzzzzz...', '..zsz......zSz..', '..zS........Sz..', '..zS........Sz..', '..zSz......zSz..', '...zSSzzzzSSz...', '....zzSSSSzz....'],
    // 火9 火山の指輪（エピック）
    ['...e...yy...e...', '.....e.ee.e.....', '......eyye......', '.....TTyyTT.....', '....TteyyetT....', '....TtteettT....', '...TteeyyeetT...', '...TtzteetztT...',
      '..TtttzyyztttT..', '..TTTTTTTTTTTT..', '..TsT......TtT..', '..Tt........tT..', '..Tt........tT..', '..TtT......TtT..', '...TttTTTTttT...', '....TTttttTT....'],
    // 火10 火の鳥の指輪（レジェンダリー）
    ['y..............y', 'yy....y..y....yy', 'yey...yyyy...yey', 'yeeyy.yeey.yyeey', '.yeeeyorroyeeey.', '.yeeeorwwroeeey.', '..yyeorrrroeyy..', '...yyyorroyyy...',
      '....yyyooyyy....', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 火11 炎冠の指輪（レジェンダリー）
    ['.......yy.......', '....y..ee..y....', '....e.yeey.e....', '.y.yeyemdeyey.y.', '.eyemeemdeedeye.', '.emmmmmlmddddde.', '.YyyyyyYYyyyyyY.', '.YyryyYrrYyyryY.',
      '.YYYYYYYYYYYYYY.', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 火12 竜眼の指輪（レジェンダリー）
    ['m..............d', 'md............dd', '.md..YYYYYY..dd.', '.mdYYyeeeeyYYdd.', '..YyeeykkyeeyY..', '.YyeywykkywyeyY.', '..YyeeykkyeeyY..', '...YYyeeeeyYY...',
      '.....YYYYYY.....', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 火13 業火の王環（ユニーク）
    ['..w....yy....w..', '.www..yeey..www.', '..w.y.emde.y.w..', 'y...eyemdeye...y', 'ey.yemmmdddey.ye', 'eeyemoooooodeyee', 'meeemoyyyyodeeed', 'mmemoyywwyyodedd',
      '.mmmoywwwwyoddd.', 'y.mmmoyyyyoddd.y', 'ey.YmmooooddY.ye', 'meYwY......YyYed', '.mYy........yYd.', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 火14 双竜の炎環（ユニーク）
    ['...y........y...', '..ym........dy..', '.mmlmm.ee.ddmdd.', 'mllwmmeyyeddwmmd', 'mlmmmoywwyodddmd', 'mld.o.eyye.o.dmd', 'mld....ee....dmd', 'mld..........dmd',
      'yld..........dmy', 'mld..........dmd', 'mmld........dmdd', '.mlld......dmmd.', '.ymlldmmdddmmdy.', '..mmllllmmmmdd..', '...ymmymdyddy...', '.....mm..dd.....'],
    // 火15 太陽王の指輪（ユニーク）
    ['.w.....yy.....w.', 'www.y.eyye.y.www', '.w.yeeeeeeeey.w.', 'y.yeeyyyyyyeey.y', '.yeeyywwwwyyeey.', 'yyeyywwwwwwyyeyy', 'yyeyywwwwwwyyeyy', '.yeeyywwwwyyeey.',
      'y.yeeyyyyyyeey.y', '..yyeeeeeeeeyy..', '.y.YyyYYYYyyY.y.', '..YwY......YyY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
  ],
  water: [
    // 水1 貝の指輪（コモン）
    ['................', '................', '................', '......iwwi......', '.....iwiiwi.....', '.....iwiiwi.....', '......SSSS......', '.....zzsszz.....',
      '....zwszzssz....', '...zwz....zsz...', '...zs......sz...', '...zs......sz...', '...zsz....zsz...', '....zsszzssz....', '.....zzsszz.....', '................'],
    // 水2 水の輪（コモン）
    ['.......l........', '......olm.......', '.......o........', '................', '....oooooooo....', '..oolllllllmoo..', '.olloooooooommo.', '.olo........omo.',
      '.olmo......ommo.', '.owlmooooooommo.', '..owllmmmmmmmo..', '...oolmmmmmoo...', '.....oooooo.....', '................', '................', '................'],
    // 水3 珊瑚の指輪（コモン）
    ['................', '.....w.....w....', '..w...r...r..w..', '...r..rr.rr.r...', '....rrrR.Rrrr...', '...rrR.....Rrr.w', '..rrR.......Rrr.', '...rR.......Rr..',
      '...rR.......Rr..', '..rrR.......Rrr.', '...rrR.....Rrr..', '....rrRRRRRrr...', '.....rrrrrrr....', '................', '................', '................'],
    // 水4 しずくの指輪（レア）
    ['.......oo.......', '......olmo......', '......olmo......', '.....olmdmo.....', '.....owmdwo.....', '....olmmddmo....', '....olmmddmo....', '....zommddoz....',
      '...zwsoooossz...', '..zwz......zsz..', '..zs........sz..', '..zs........sz..', '..zs........sz..', '..zsz......zsz..', '...zsszzzzssz...', '....zzsssszz....'],
    // 水5 波の指輪（レア）
    ['.........ww.....', '.......wwllww...', '......wllmmllw..', '.....wlmmoo.wlw.', '....wlmmo....w..', '....olmmo...w...', '...olmmmmo......', '...ollmmmmmmo...',
      '...zwoooooosz...', '..zwz......zsz..', '..zs........sz..', '..zs........sz..', '..zs........sz..', '..zsz......zsz..', '...zsszzzzssz...', '....zzsssszz....'],
    // 水6 氷の指輪（レア）
    ['.......iw.......', '...i...iwc..i...', '..iwc.iwwc.iwc..', '..iwc.iwwc.iwc..', '...iwciwwciwc...', '....iwiwwcwc....', '...bbiiwwccbb...', '..biibbbbbbccb..',
      '.bicb......bccb.', '.biwb......bccb.', '.biwb......bccb.', '.bicb......bccb.', '..biibbbbbbccb..', '...bbiiicccbb...', '.....bbbbbb.....', '................'],
    // 水7 三叉の指輪（エピック）
    ['.......yy.......', '..y...yyyy...y..', '.yy....yy....yy.', '..y....yy....y..', '..y....yy....y..', '..yy...yy...yy..', '...yyyyyyyyyy...', '.....olmdmo.....',
      '.....olmdmo.....', '...YyyooooyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 水8 真珠貝の指輪（エピック）
    ['..ll.ll..mm.mm..', '.lmllmllmmdmmdm.', 'llmllmllmmdmmdmm', 'llmllmllmmdmmdmm', '.llmlmllmmdmdmm.', '..ll..wwww..mm..', '.o...swwwws...o.', '.om..swwwws..do.',
      '.ommm.ssss.dddo.', '..ommmmmdddddo..', '..zwz......zsz..', '..zs........sz..', '..zs........sz..', '..zsz......zsz..', '...zsszzzzssz...', '....zzsssszz....'],
    // 水9 渦潮の指輪（エピック）
    ['.....bbbbbb.....', '...bbwwwwllbb...', '..bwwlmmmmwlmb..', '..bwlmwwwmmwmb..', '..bwmwlbbwmwmb..', '..blmwmwwlmlmb..', '..blmmwlllmmmb..', '...bbmmmmmmbb...',
      '.....bbbbbb.....', '...zsszzzzssz...', '..zwz......zsz..', '..zs........sz..', '..zs........sz..', '..zsz......zsz..', '...zsszzzzssz...', '....zzsssszz....'],
    // 水10 海竜の指輪（レジェンダリー）
    ['..........y.y...', '..c......myymy..', '.cic...mmlllmmm.', '.cicm.wwmlkllmm.', '..cmmwwwwmmmlmm.', '..mlm.ww...mlmmc', '.cmlm.......mlmc', '..mlm.......mlm.',
      '.cmlm.......mlmc', '..mlm.......mlm.', '.cmlmm.....mmlmc', '..mmlmmmmmmmlmm.', '...mmlllllllmm..', '.c...mmmmmmm..c.', '....c..c..c.....', '................'],
    // 水11 氷冠の指輪（レジェンダリー）
    ['.......ii.......', '...i...ww...i...', '...w..iwwi..w...', 'i..wi.iwwi.iw..i', 'w.iwi.iwwi.iwi.w', 'wiiwwiwwwwiwwiiw', 'wiiwwiwwwwiwwiiw', 'YyyyyyyYYyyyyyyY',
      'YymmyyYmdYyyddyY', 'YYYYYYYYYYYYYYYY', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 水12 双波の指輪（レジェンダリー）
    ['..www......www..', '.wllmw....wdmmw.', 'wlmmmlw..wmdddmw', 'wlmo.wl..mw.odmw', 'wlmo..w..w..odmw', 'wlmmo.oooo.oddmw', '.wlmmolwwmoddmw.', '.wllmolmdmodmmw.',
      '..wlmmooooddmw..', '...wwyYYYYyww...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 水13 海神の王環（ユニーク）
    ['.w.....yy.....w.', 'www.y..yy..y.www', '.w..yy.yy.yy..w.', 'c...yyyyyyyy...c', 'cl..YyyyyyyY..mc', 'clm.olllmmmo.dmc', 'clmcolwlmwmocdmc', '.lmcolmmddmocdm.',
      '..mcolmmddmocd..', '...c.ommddo.c...', '...YyyooooyyY...', '..YwY......YyY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 水14 深海の眼（ユニーク）
    ['.bb..........bb.', 'bmmb........bddb', 'b.bmb.cccc.bdb.b', '...bmcciiccdb...', '...bmcwkkwcdb...', '..bmbcikkicbdb..', '..bmbcciiccbdb..', '.bmb..cccc..bdb.',
      '.bmbbbbbbbbbbdb.', 'bmb..........bdb', 'bmbzsszzzzsszbdb', 'bmzwz......zszdb', 'bizs........szib', 'bmbsz......zsbdb', '.bmbsszzzzssbdb.', '..bbzzsssszzbb..'],
    // 水15 永久氷の指輪（ユニーク）
    ['.w.i...ww...i.w.', 'www.i.iwwi.i.www', '.w...ilwwmi...w.', '...i.lcwwcm.i...', '..iiilcwwcmiii..', '..iiilcwwcmiii..', '...i.lcwwcm.i...', '.....ilwwmi.....',
      '....i.iwwi.i....', '...i...ww...i...', '...biibbbbiib...', '..bwb......bib..', '..bi........ib..', '..bib......bib..', '...biibbbbiib...', '....bbiiiibb....'],
  ],
  thunder: [
    // 雷1 ナットの指輪（コモン）
    ['................', '................', '................', '....zzzzzzzz....', '...zsSSSSSSSz...', '..zsSSzzzzSSSz..', '.zsSSz....zSSSz.', 'zsSSz......zSSSz',
      'zSSSz......zSSSz', '.zSSSz....zSSSz.', '..zSSSzzzzSSSz..', '...zSSSSSSSSz...', '....zzzzzzzz....', '................', '................', '................'],
    // 雷2 銅線の指輪（コモン）
    ['................', '.....e....e.....', '......e..e......', '.......ee.......', '....eNeeeeNe....', '...eNeNNNNeNe...', '..NeN......NeN..', '..eN........Ne..',
      '..Ne........eN..', '..eN........Ne..', '..NeN......NeN..', '...eNeNNNNeNe...', '....eNeeeeNe....', '................', '................', '................'],
    // 雷3 磁石の指輪（コモン）
    ['................', '.......c........', '....ss..c.ss....', '...sssz..zsss...', '..zrrrz..zrrrz..', '.zrrz......zrrz.', '.zrrz......zrrz.', '.zrrz......zrrz.',
      '.zrrrz....zrrrz.', '..zrrrzzzzrrrz..', '...zzrrrrrrzz...', '.....zzzzzz.....', '................', '................', '................', '................'],
    // 雷4 稲妻の指輪（レア）
    ['........oooo....', '.......ollmo....', '......ollmo.....', '.....ollmoooo...', '.....oolllmmo...', '.......ollmo....', '......olmmo.....', '....zzolmozz....',
      '...zwszoozssz...', '..zwz......zsz..', '..zs........sz..', '..zs........sz..', '..zs........sz..', '..zsz......zsz..', '...zsszzzzssz...', '....zzsssszz....'],
    // 雷5 コイルの指輪（レア）
    ['................', '................', '.....Y.YY.Y.....', '...YyYyyyyYyY...', '..YyyYYYYYYyyY..', '.YyYY......YYyY.', '..yY....c...Yy..', '.YyY...cc...YyY.',
      '..yY...c....Yy..', '.YyY........YyY.', '..yYY......YYy..', '.YyyYYYYYYYYyyY.', '...YyYyyyyYyY...', '.....Y.YY.Y.....', '................', '................'],
    // 雷6 雷雲の指輪（レア）
    ['................', '.....ssssss.....', '..ssswwsswwsss..', '.sswsssssssswss.', 'sssssssSSsssssss', 'sSSsSSSSSSSSsSSs', '.zzSzzzzzzzzSzz.', '....zzSSSSzz....',
      '...zsSzzzzSSz...', '..zsz...lm.zSz..', '..zS..lmmm..Sz..', '..zS...lm...Sz..', '..zS..lm....Sz..', '..zSz......zSz..', '...zSSzzzzSSz...', '....zzSSSSzz....'],
    // 雷7 プラズマの指輪（エピック）
    ['.....cccccc.....', '...ccvvvvlvcc...', '..cvvvvvlvvvvc..', '..cvvvvvlvvvvc..', '..clllvwwvvllc..', '..cvvvlwwllvvc..', '..cvvlvvvvvvvc..', '...cclvvvvvcc...',
      '.....cccccc.....', '...zSSzzzzSSz...', '..zsz......zSz..', '..zS........Sz..', '..zS........Sz..', '..zSz......zSz..', '...zSSzzzzSSz...', '....zzSSSSzz....'],
    // 雷8 雷紋の印章（エピック）
    ['....YYYYYYYY....', '...YzzzzzllzY...', '..YzzzzzllzzzY..', '.YzzzzzllzzzzzY.', '.YzzzzlllllzzzY.', '.YzzzzzzllzzzzY.', '..YzzzzllzzzzY..', '...YzzlzzzzzY...',
      '....YYYYYYYY....', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 雷9 双雷の指輪（エピック）
    ['mm............dd', 'mlm..........dmd', 'mllm........dmmd', '.mllmmm..dddmmd.', '.mmlllm..dmmmdd.', '...mllm..dmmd...', '....mlm..dmd....', '....zmlccmdz....',
      '...zwszcczssz...', '..zwz......zsz..', '..zs........sz..', '..zs........sz..', '..zs........sz..', '..zsz......zsz..', '...zsszzzzssz...', '....zzsssszz....'],
    // 雷10 雷鳥の指輪（レジェンダリー）
    ['Y..............Y', 'yyY....yy....Yyy', 'yyyyY..yy..Yyyyy', '.yyyyyYyyYyyyyy.', 'cy.yyyooooyyy.yc', '..cy.ocwwco.yc..', '....coccccoc....', '....YYooooYY....',
      '...YwyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 雷11 雷神の太鼓環（レジェンダリー）
    ['....y.yyyy.y....', '...ywyywwyywy...', '..Y.y.yyyy.y.Y..', '.y............y.', 'ywy...oooo...ywy', '.y...ocwwco...y.', '.Y...occcco...Y.', '..Y...oooo...Y..',
      '...Y........Y...', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 雷12 雷塔の指輪（レジェンダリー）
    ['.c...ccwwcc...c.', 'c.c..cwwwwc..c.c', '.c....cccc....c.', 'c.c...SssS...c.c', '.c..yyyyyyyy..c.', '......SssS......', '...yyyyyyyyyy...', '......SssS......',
      '..yyyyyyyyyyyy..', '.....zSssSz.....', '...zSSzzzzSSz...', '..zsz......zSz..', '..zS........Sz..', '..zSz......zSz..', '...zSSzzzzSSz...', '....zzSSSSzz....'],
    // 雷13 雷帝の王環（ユニーク）
    ['.w.....yy.....w.', 'www.y..yy..y.www', '.w..yy.yy.yy..w.', '....yyyyyyyy....', 'll..yyyyyyyy..mm', '.ll.occcccco.mm.', 'lll.ocwwwwco.mmm', '.lllocwwwwcommm.',
      '...l.occcco.m...', '..ll..oooo..mm..', '.llYyyYYYYyyYmm.', 'l.YwY......YyY.m', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 雷14 大嵐の指輪（ユニーク）
    ['sswssscwwcssswss', '.SSSSSSSSSSSSSS.', '..sswsssssswss..', '...SSSSSSSSSS...', '.l.sswsssswss.m.', 'll..SSSSSSSS..mm', '.ll..ssssss..mm.', '..l..SSSSSS..m..',
      '.l....ssss....m.', '.......SS.......', '...zSSzzzzSSz...', '..zsz......zSz..', '..zS........Sz..', '..zSz......zSz..', '...zSSzzzzSSz...', '....zzSSSSzz....'],
    // 雷15 天雷の竜環（ユニーク）
    ['.w........c.c...', 'www....mmmlmlm..', '.w...mmlllklllm.', '....mllmmmmmllmm', '...mllm....mmmm.', '..mllm...c....c.', 'cmllm...cwc.....', '.mlm...cwwwc....',
      '.mlm....cwc..mm.', 'cmllm....c..mlm.', '..mllm.....mllmc', '...mllmmmmmllm..', '..c.mmlllllmm...', '......mmmmm.....', '................', '................'],
  ],
  earth: [
    // 土1 木の指輪（コモン）
    ['................', '........gg......', '.......gG.......', '...NNNNNNNNNN...', '..NnnnnnNnnnnN..', '.NnnNNNNNNNNnnN.', '.NnN........NnN.', '.NNN........NnN.',
      '.NnN........NNN.', '.NnnNNNNNNNNnnN.', '..NnnnNnnnnnnN..', '...NNNNNNNNNN...', '................', '................', '................', '................'],
    // 土2 石の輪（コモン）
    ['................', '................', '................', '...TTTTTTTTT....', '..TtttttttttT...', '.TtttTTTTTtttT..', '.TttT.....TttT..', '.TtT.......TtTT.',
      '.TtT.......TttT.', '.TttT.....TtttT.', '..TttTTTTTtttT..', '..TTttttttttT...', '....TTTTTTTT....', '................', '................', '................'],
    // 土3 骨の指輪（コモン）
    ['................', '..w.w......w.w..', '..www......www..', '...wwS....Sww...', '..SwS......SwS..', '..Sw........wS..', '..Sw........wS..', '..Sw........wS..',
      '..SwS......SwS..', '...SwwSSSSwwS...', '....SSwwwwSS....', '................', '................', '................', '................', '................'],
    // 土4 翠晶の指輪（レア）
    ['.......gg.......', '......gwgG......', '...g..gwgG......', '..gwG.gwgG.gg...', '..gwgGgwgGgwG...', '...gwGgggGgG....', '....gGGgGGG.....', '....NNnnnnNN....',
      '...NnnNNNNnnN...', '..NnN......NnN..', '..Nn........nN..', '..Nn........nN..', '..Nn........nN..', '..NnN......NnN..', '...NnnNNNNnnN...', '....NNnnnnNN....'],
    // 土5 若葉の指輪（レア）
    ['................', '...gg......gg...', '..gGgg....ggGg..', '...ggGg..gGgg...', '....NNggggNN....', '...NnnNNNNnnN...', '.gNnN......NnN..', 'gGgn........nN..',
      '.gNn........nNg.', '..Nn........nNGg', '..NnN......NnNg.', '...NnnNNNNnnN...', '....NNnnnnNN....', '................', '................', '................'],
    // 土6 琥珀の指輪（レア）
    ['................', '.....YYYYYY.....', '...YYyyyyyeYY...', '..YywyyyyyeeeY..', '..YyyykykyeeeY..', '..YyyyykyeeeeY..', '...YYeeeeeeYY...', '....SYYYYYYS....',
      '...SwwSSSSwwS...', '..SwS......SwS..', '..Sw........wS..', '..Sw........wS..', '..Sw........wS..', '..SwS......SwS..', '...SwwSSSSwwS...', '....SSwwwwSS....'],
    // 土7 鉱脈の指輪（エピック）
    ['......TT........', '....TTttTTT.....', '...TttcttttT....', '..TttcctTtrtTT..', '..TtttTtttrrtT..', '.TtgttttTttttT..', '.TggtTttycttT...', '..TTTTttyyTTT...',
      '..TstttttttttT..', '.TstTTTTTTTTttT.', '.TtT........TtT.', '.TtT........TtT.', '.TtT........TtT.', '.TttTTTTTTTTttT.', '..TttttttttttT..', '...TTTTTTTTTT...'],
    // 土8 獣牙の指輪（エピック）
    ['s..............s', 'sw............ws', 'sww..........wws', '.sww........wws.', '.swww.GGGG.wwws.', '..swwGgwwgGwws..', '..sswGggggGwss..', '...ssSGGGGSss...',
      '...SwwSSSSwwS...', '..SwS......SwS..', '..Sw........wS..', '..Sw........wS..', '..Sw........wS..', '..SwS......SwS..', '...SwwSSSSwwS...', '....SSwwwwSS....'],
    // 土9 大樹の指輪（エピック）
    ['.....gggggg.....', '...gggggggggg...', '..gggGggggGggg..', '.gggGggggggGggg.', '.gGggggGGggggGg.', '..gGGgGGGGgGGg..', '...GG.NnnN.GG...', '......NnnN......',
      '.....NNnnNN.....', '...NnnNNNNnnN...', '..NnN......NnN..', '..Nn........nN..', '..Nn........nN..', '..NnN......NnN..', '...NnnNNNNnnN...', '....NNnnnnNN....'],
    // 土10 山脈の指輪（レジェンダリー）
    ['.......w........', '......wwT.......', '.....wwtTT......', '..w..wttTTT.....', '.wwT.tttTTTw....', '.wtTTtttTTwwT...', 'wttTTTttTTwtTT..', 'tttTTTTtTtttTTT.',
      'gggggGGggggGGGGg', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 土11 樹角の冠環（レジェンダリー）
    ['.g.g........g.g.', '.n.n.g....g.n.n.', '.n.n.n....n.n.n.', '.nnn.n....n.nnn.', '..nnnn....nnnn..', '...nnnGGGGnnn...', '....nGgwwgGn....', '....nGggggGn....',
      '.....nGGGGn.....', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 土12 石門の指輪（レジェンダリー）
    ['.TTgTTTTTTTTgTT.', '.TtsttttttttstT.', '.TTTTTTTTTTTTTT.', '..TtT......TtT..', '..TtT..gg..TtT..', '..TsT.gwwg.TsT..', '..TtT.gggg.TtT..', '.gTtT..gg..TtTg.',
      '..TTTyyyyyyTTT..', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 土13 大地の王環（ユニーク）
    ['.w.....gg.....w.', 'www...gwwg...www', '.w.g..gwwg..g.w.', '..gwG.gwwg.Gwg..', 'g.gwG.gwwg.Gwg.g', 'gw.gwGgwwgGwg.wg', 'gwGgwGgwwgGwgGwg', '.gwGgwGwwGwgGwg.',
      '.YyyyyyYYyyyyyY.', '..YyeyyYYyyeyY..', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 土14 化石竜の環（ユニーク）
    ['..s.............', '.sw...ssss......', '..swsswwwwss....', '...swwkwwwwws...', '...swwwwwwsSwS..', '...sw.w.ws..wSw.', '....s.s.s....wwS', '..w...yy.....Sw.',
      '.sw..yywe....wwS', '.wS..yyee....Sw.', 'Sww...ee.....wwS', '.wSw........wSw.', '..wwSw....wSww..', '.S.wwSwwSwwSw.S.', '....S.wSwSw.S...', '......S...S.....'],
    // 土15 黄金郷の指輪（ユニーク）
    ['.w..e.ywwy.e..w.', 'www...yyyy...www', '.w..e.YYYY.e..w.', '......yyyy......', '....YYYYYYYY....', '....yyyeeyyy....', '..YYYYYeeYYYYY..', '..yyyyyeeyyyyy..',
      'YYYYYYYeeYYYYYYY', 'yygyyyyeeyyyygyy', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
  ],
  light: [
    // 光1 白銀の輪（コモン）
    ['................', '................', '.......yy.......', '....SSwwwwSS....', '...SwwSSSSwwS...', '..SwS......SwS..', '..Sw........wS..', '..Sw........wS..',
      '..Sw........wS..', '..SwS......SwS..', '...SwwSSSSwwS...', '....SSwwwwSS....', '................', '................', '................', '................'],
    // 光2 星くずの輪（コモン）
    ['................', '................', '.......w........', '......www.......', '.......w........', '.....YYYYYY.....', '..YYYyyyyyyYYY..', '.YyyYY....YYyyY.',
      '.YyY........YyY.', '.YyyYY....YYyyY.', '..YYYyyyyyyYYY..', '.....YYYYYY.....', '................', '................', '................', '................'],
    // 光3 三日月の輪（コモン）
    ['................', '................', '.....oooooo.....', '...oollllllmo...', '..ollmmooooomo..', '.ollmoo.....omo.', '.olmmo.......oo.', '.olmmo.......o..',
      '.olmmo..........', '.olmmmo......o..', '.ollmmmo....omo.', '..ollmmmooommo..', '...oolllmmmoo...', '.....oooooo.....', '................', '................'],
    // 光4 星の指輪（レア）
    ['.......lm.......', '......llmm......', '......lwwm......', '.lllllwwwwmmmmm.', '..llwwwwwwwwmm..', '...lwwwwwwwwm...', '...llwwlmwwmm...', '..lllYyyyyYmmm..',
      '..lYwyYYYYyyYm..', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 光5 羽根の指輪（レア）
    ['................', '.....sssss......', '...sswwwwwss....', '..swwwsssswws...', '.swwss....sswws.', '.swws......swws.', 'swws........swws', 'swws........swws',
      'swws........sws.', '.swws.......ws..', '.swwss.....ws...', '..swwwss...s....', '...sswwwyy......', '.....sssyyy.....', '..........yy....', '................'],
    // 光6 光輪の指輪（レア）
    ['....yyyyyyyy....', '...y........y...', '....yyyyyyyy....', '................', '......swws......', '.....swwwws.....', '.....swwwws.....', '....YYssssYY....',
      '...YwyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 光7 天使の指輪（エピック）
    ['................', '.ww..........ww.', 'wwww........wwww', 'wwsww.YYYY.wwsww', '.wwswYlwwmYwsww.', '..wwwYllmmYwww..', '...wwYlmdmYww...', '....wYYYYYYw....',
      '...YwyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 光8 虹の指輪（エピック）
    ['.....rrrrrr.....', '...rryyyyyyrr...', '..rryyggggyyrr..', '.rryyggccggyyrr.', '.ryygcc..ccgyyr.', 'rryggc....cggyrr', 'rygc..wwww..cgyr', 'wwww.wwssww.wwww',
      'wwwww.ssss.wwwww', '...zsszzzzssz...', '..zwz......zsz..', '..zs........sz..', '..zs........sz..', '..zsz......zsz..', '...zsszzzzssz...', '....zzsssszz....'],
    // 光9 月光の指輪（エピック）
    ['.......lll......', '.....llmm.......', '....llm......w..', '...llm......www.', '...llm.......w..', '...llmm.....m...', '....llmmm.mmm...', '....zzllmmmz....',
      '...zwszzzzssz...', '..zwz......zsz..', '..zs........sz..', '..zs........sz..', '..zs........sz..', '..zsz......zsz..', '...zsszzzzssz...', '....zzsssszz....'],
    // 光10 聖印の指輪（レジェンダリー）
    ['.YYYYYYYYYYYYYY.', '.YwwwwwyywwwwwY.', '.YwwwwwyywwwwwY.', '.YyyyyyyyyyyyyY.', '.YwwwwwyywwwwwY.', '..YwwwwyywwwwY..', '..YwwwwyywwwwY..', '...YwwwyywwwY...',
      '....YYYyyYYY....', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 光11 熾天使の指輪（レジェンダリー）
    ['..ww........ww..', '.wwsw......wsww.', '.wsww......wwsw.', '..wwsw.yy.wsww..', 'ww.wwwylmywww.ww', 'wswwwyllmmywwwsw', 'wwswwylwwmywwsww', '.wwww.ylmy.wwww.',
      '..ww...yy...ww..', '.www........www.', 'wswYyyYYYYyyYwsw', 'wwYwY......YyYww', 'w.Yy........yY.w', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 光12 星冠の指輪（レジェンダリー）
    ['.......ww.......', '..w...wwww...w..', '.www...ww...www.', '..w....yy....w..', '..y..y.yy.y..y..', '..yy.yyyyyy.yy..', '..yyyyyyyyyyyy..', '..ylyyymdyyymy..',
      '..YYYYYYYYYYYY..', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 光13 天帝の王環（ユニーク）
    ['.w..yyyyyyyy..w.', 'wwwy........ywww', '.w..yyyyyyyy..w.', 'www...YYYY...www', 'wswwwYlwwmYwwwsw', 'wwswwYllmmYwwsww', '.wwswYlmdmYwsww.', 'w.wwwYmmddYwww.w',
      'ww.ww.YYYY.ww.ww', '.ww...yyyy...ww.', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 光14 星辰の環（ユニーク）
    ['.......lm.......', '.w.....ww.....w.', 'www...lwwm...www', '.w...lwwwwm...w.', 'y..llwwwwwwmm..y', 'y.lwwwwwwwwwwm.y', '.y.llwwwwwwmm.y.', '..y..lwwwwm..y..',
      '...y..lwwm..y...', '....y..ww..y....', '...YyyYlmYyyY...', '..YwY......YyY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 光15 光輝の金剛（ユニーク）
    ['w..w...ww...w..w', '.w............w.', '...iiiiiiiiii...', '..iwwiwccwiwwi..', '.iiiiiiiiiiiiii.', '..cwiwicciwiwc..', '...cwiwccwiwc...', '....cwicciwc....',
      '.....cwccwc.....', '......cccc......', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
  ],
  dark: [
    // 闇1 黒鉄の輪（コモン）
    ['................', '................', '................', '..zzzzzzzzzzzz..', '.zSSSSsSSSSSSSz.', '.zSzzzzzzzzzzSz.', '.zSz........zSz.', '.zsz........zSz.',
      '.zSz........zSz.', '.zSz........zsz.', '.zSzzzzzzzzzzSz.', '.zSSSSSSSsSSSSz.', '..zzzzzzzzzzzz..', '................', '................', '................'],
    // 闇2 いばらの輪（コモン）
    ['................', '....m......m....', '.....d..m.d.....', '.m..oddddddo..m.', '..dodd....ddod..', '...do......od...', '..od........do.m', 'mddo........od..',
      '..od........ddm.', '..do........od..', '.mdod......dod..', '...oddd..dddo.m.', '..m..oddddo.....', '.......d...m....', '.......m........', '................'],
    // 闇3 釘の指輪（コモン）
    ['................', '....z.....s.....', '...zSz...sS.....', '....zSz.sS......', '.....zSSSSSz....', '...zSSzzzzSSz...', '..zSz......zSz..', '..zS........Sz..',
      '..zS........Sz..', '..zS........Sz..', '..zSz......zSz..', '...zSSzzzzSSz...', '....zzSSSSzz....', '................', '................', '................'],
    // 闇4 髑髏の指輪（レア）
    ['.....swwwws.....', '....swwwwwws....', '....swwwwwws....', '....skkwwkks....', '....skkwwkks....', '....swwkkwws....', '.....swwwws.....', '....zwswwswz....',
      '...zsSzzzzSSz...', '..zsz......zSz..', '..zS........Sz..', '..zS........Sz..', '..zS........Sz..', '..zSz......zSz..', '...zSSzzzzSSz...', '....zzSSSSzz....'],
    // 闇5 血石の指輪（レア）
    ['................', '......RRRR......', '.....RrrrrR.....', '....RrwrrrrR....', '....RrrrrrRR....', '....RrrrrrRR....', '.....RrrrRR.....', '....ooRRRRoo....',
      '...ordoooodro...', '..oro..r...oro..', '..or...r....do..', '..oR...R....do..', '..od........do..', '..odo......odo..', '...oddooooddo...', '....ooddddoo....'],
    // 闇6 月蝕の指輪（レア）
    ['......llll......', '.....lwlood.....', '....lwlooood....', '....lloooood....', '....lloooood....', '....lmlooood....', '.....lmlood.....', '....zzmmddzz....',
      '...zwszzzzssz...', '..zwz......zsz..', '..zs........sz..', '..zs........sz..', '..zs........sz..', '..zsz......zsz..', '...zsszzzzssz...', '....zzsssszz....'],
    // 闇7 呪眼の指輪（エピック）
    ['.m..m..md..d..d.', '..m.m..md..d.d..', '...mmmmmddddd...', '..mmwwwwwwwwdd..', '.mwwwrrrrrrwwwd.', 'mwwwrrkkkkrrwwwd', '.mwwwrrrrrrwwwd.', '..mmwwwwwwwwdd..',
      '....mmmmdddd....', '...oddooooddo...', '..omo......odo..', '..od........do..', '..od........do..', '..odo......odo..', '...oddooooddo...', '....ooddddoo....'],
    // 闇8 毒蛇の指輪（エピック）
    ['......ommo......', '.....ormmro.....', '....oomrrmoo....', '...omdlllldmo...', '...omdlwwldmo...', '...omdlllldmo...', '....omdlldmo....', '....oomlldoo....',
      '...olmoooommo...', '..olo......omo..', '..om........mo..', '..om........mo..', '..om........mo..', '..omo......omo..', '...ommoooommoom.', '....oommmmoo..o.'],
    // 闇9 蜘蛛の指輪（エピック）
    ['.m...m....d...d.', 'm.m.m.m..d.d.d.d', 'm..mm..RR..dd..d', '....mmRrrRdd....', 'mmmmmRrwwrRddddd', '....mRrrrrRd....', '..mmm.RrrR.ddd..', '.m.....RR.....d.',
      'm..............d', '...zSSzzzzSSz...', '..zsz......zSz..', '..zS........Sz..', '..zS........Sz..', '..zSz......zSz..', '...zSSzzzzSSz...', '....zzSSSSzz....'],
    // 闇10 蝙蝠翼の指輪（レジェンダリー）
    ['m..............d', 'mm...m....d...dd', 'mdm..mm..dd..ddd', 'mddmmdRRRRdddddd', 'mdddmRrwwrRddddd', 'mdmddRrrrrRddddd', 'md.md.RrrR.dd.dd', 'm..m...RR...d..d',
      '.......YY.......', '...YyyYYYYyyY...', '..YwY......YyY..', '..Yy........yY..', '..Yy........yY..', '..YyY......YyY..', '...YyyYYYYyyY...', '....YYyyyyYY....'],
    // 闇11 死神の指輪（レジェンダリー）
    ['...ssssssss.....', '.ssSSzzzzzzSSNN.', 'sSz...oooo....N.', 's....oddddo...N.', '....odwwwwdo..N.', '....odkwwkdo..N.', '....odwkkwdo..N.', '....oodwwdoo..N.',
      '...zsoddddoSz.N.', '..zsz......zSzN.', '..zS........SzN.', '..zS........SzN.', '..zS........SzN.', '..zSz......zSzN.', '...zSSzzzzSSz.N.', '....zzSSSSzz....'],
    // 闇12 茨冠の指輪（レジェンダリー）
    ['.l.....lm.....m.', '.m..l..md..m..d.', '.m..m..md..d..d.', '.mm.mm.md.dd.dd.', '.dmmdmmdddddddd.', '.mdrmdmrrdddrdd.', '.dmmdmmdddddddd.', '..m..m.YY.d..d..',
      '......YYYY......', '...zYYzzzzYYz...', '..zyz......zYz..', '..zY........Yz..', '..zY........Yz..', '..zYz......zYz..', '...zYYzzzzYYz...', '....zzYYYYzz....'],
    // 闇13 魔王の王環（ユニーク）
    ['.l..r......r..m.', 'lm.rrr.yy.rrr.dm', 'mmd.r.yyyy.r.ddd', 'mmd..ommddo..ddd', '.mmdommmdddoddd.', '..mmommmdddodd..', '...dorrmdrrod...', '....omrmdrdo....',
      '.....ommddo.....', '.....wmwwdw.....', '...zYYzzzzYYz...', '..zyz......zYz..', '..zY........Yz..', '..zYz......zYz..', '...zYYzzzzYYz...', '....zzYYYYzz....'],
    // 闇14 亡霊の指輪（ユニーク）
    ['......wwww......', '.l...wwwwww...m.', 'lml..wkwwkw..mdm', 'lkl..wwwwww..mkm', 'lml..wwkkww..mdm', '.lm..wwwwww..dm.', '..ml.swwwws.md..', '.ml...swws...md.',
      '..m...swws...d..', '.......ss.......', '...oddooooddo...', '..omo......odo..', '..od........do..', '..odo......odo..', '...oddooooddo...', '....ooddddoo....'],
    // 闇15 終焉の指輪（ユニーク）
    ['.w.....lm.....w.', 'www....md....www', '.w....lmdm....w.', '..l...mddd...m..', '...ml.mddd.md...', '....mdRrrRdd....', 'lmmmdRrwwrRddddm', '....mdRrrRdd....',
      '...ml.mddd.md...', '..l...mddd...m..', '...oddlmdmddo...', '.momo......odod.', '..od........do..', 'm.odo......odo.d', '..moddooooddod..', '....ooddddoo....'],
  ],
}
