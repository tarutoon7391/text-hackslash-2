// ボスの待機アニメ（2コマ目）
// 戦闘画面でボスの絵を2コマで動かす。1コマ目は bosses.js の絵そのもの、2コマ目は「1コマ目から変わる行だけ」をここに書く
// （bosses.js の絵は書き換えていない。動きは1〜2マスぶん：頭が沈む・翼を下ろす・炎や光がまたたく など）
//
// base：もとにした1コマ目の合言葉（enemySprites.js の spriteHash）。1コマ目を描き直すと合わなくなり、
//       その2コマ目は使われなくなる（ずれた絵を出さないため。その敵は上下にゆれるだけに戻る）。
//       描き直したら、2コマ目も描き直して base を新しい合言葉にする（npm run check:sprites が今の合言葉を教えてくれる）
// rows：{ 行番号: その行の2コマ目 }。書いていない行は1コマ目と同じ
// 足す時：キーは種族の id。16×16の敵にも同じ書き方で足せる

export const BOSS_IDLE_FRAMES = {
  // 炎の魔人：冠の炎がゆらぐ（真ん中が縮んで、両わきが伸びる）。しっぽの先が横にゆれる
  flameDjinn: {
    base: '6c73c939',
    rows: {
      0: '........................',
      1: '..o....o...oo...o....o..',
      2: '.oMo..oyo.oyyo.oyo..oMo.',
      22: '..........oommoo........',
      23: '............oo..........',
    },
  },
  // 大海蛇：頭がゆっくり沈む。しっぽの先が持ち上がる
  seaSerpent: {
    base: '4e3a74bb',
    rows: {
      0: '........................',
      1: '.....oooooooo.oo........',
      2: '....ommmmmmmmoMMo.......',
      3: '...ommlmmmmmmmmMMo......',
      4: '..omoookmmmmmmmmoo......',
      5: '..omwwkmmmmmmmmmmo......',
      6: '.ommwwkmmmmmmmmmmMo.....',
      7: '.okmmmmmmmmmmdmmmMMo....',
      8: '.owwrrrrrmmmmmdmmoo.....',
      9: '.ommrrrromlmmmmmmo......',
      10: '..omwmoo.ollmmmdo....oo.',
      11: '..oooo...ollmmmmdo..ommo',
      12: '...........olllmmo..oMMo',
    },
  },
  // 雷神ゴーレム：胸の稲妻と角の先がまたたく
  thunderGolem: {
    base: 'ceccf9e0',
    rows: {
      1: '...olo............olo...',
      2: '..ollo............ollo..',
      3: '..ollo.oooooooooo.ollo..',
      11: 'omlmmmmmmmmmmyymmmmmmmdo',
      12: 'omlmmmmmmmmmyyymmmmmmmdo',
      13: 'ommmmommmmmyyyyyymommmdo',
      14: 'ommmmommmmmmmyyymmommmdo',
      15: 'ommmmommmmmmyyymmdommmdo',
      16: 'ommmmommmmmmyymmmdommmdo',
    },
  },
  // 岩石巨人：頭が肩に沈む
  stoneGiant: {
    base: 'f4314926',
    rows: {
      0: '........................',
      1: '........oooooooo........',
      2: '.......oMLMMMMMMo.......',
      3: '.......ommmmmmmdo.......',
      5: '.......owkmmmmkwo.......',
      6: '.......ommmmmmmdo.......',
      7: '..oooooommkkkkmmoooooo..',
    },
  },
  // 光の天使：翼を下ろす
  lightAngel: {
    base: '551350cb',
    rows: {
      2: '........oyyyyyyo........',
      3: '.oo....ommmmmmmmo....oo.',
      4: 'ollo..ommlmmmmmmmo..ollo',
      5: 'olllo.ommwwwwwwmmo.olllo',
      6: 'olllloomwwwwwwwwmoollllo',
      7: 'olllllomwwkwwkwwmolllllo',
      9: 'ollmlllmwwwddwwwmlllmllo',
      10: 'olllmlllmwwwwwwmlllmlllo',
      11: '.olllmllmmmmmmmmllmlllo.',
      12: '.olmllllmmlwwmmdllllmlo.',
      13: '..omllllmmlwwmmdllllmo..',
      14: '..ollmllmmmmmmmdllmllo..',
      15: '...olmmmmmyyyymmmmmlo...',
    },
  },
  // 月喰いフクロウ：体が沈む（月はそのまま）
  eclipseOwl: {
    base: '5f6a7014',
    rows: {
      0: '........................',
      1: '.....oo..........oo.....',
      2: '.....omo........omo.....',
      3: '.....ommoooooooommo.....',
      4: '....ommmmddmmddmmmmo....',
      5: '....ommyyymmmmyyymmo....',
      6: '....omyyyyymmyyyyymo....',
      7: 'oo..omyywkymmywkyymo..oo',
      8: 'oLo.omyykkyggykkyymo.oDo',
      9: 'oLo.ommyyymggmyyymmo.oDo',
    },
  },
  // 溶鉱炉の巨兵：胸の炉の火がゆらぐ。頭が少し沈む
  furnaceColossus: {
    base: '0a9512d7',
    rows: {
      1: '.oMMo..............oMMo.',
      2: '.oMMo....oooooo....oMMo.',
      3: '.oMMo...ommmmmmo...oMMo.',
      4: '.oMMo..omlmmmmmdo..oMMo.',
      5: '.oMMo..omkkkkkkdo..oMMo.',
      6: 'ommmmooomyykkyydooommmmo',
      10: 'ommmmomkrryrryrrkmommdmo',
      11: 'ommmmomkryyrryyrkmommdmo',
      12: 'ommmmomkyyryyryykmommdmo',
    },
  },
  // 氷の女王：杖の先の結晶がきらめく。ドレスのすその模様が流れる
  iceQueen: {
    base: '977c47c8',
    rows: {
      5: '.....oMMwkwwwwkwMMoowo..',
      6: '.....oMMwwwwwwwwMMowlwo.',
      7: '.....oMMMwwrrwwMMMwlllwo',
      8: '.....oMMMowwwwoMMMowlwo.',
      21: '.ollwwllwwllwwllwwdogo..',
    },
  },
  // 雷鳴の大将軍：胸の紋と目が白く光る
  thunderShogun: {
    base: 'a6ffb8b3',
    rows: {
      8: '....ommmkkwwkwwkkmmo....',
      12: 'oMMMMMmmmmwwmmmmMMMMMo..',
      13: 'ommmmommmwwwwmmmommmmo..',
      14: 'ommmmommmmwwmmmdommdmo..',
    },
  },
  // 遺跡の守護像：額と胸の紋様の光が消える（目は光ったまま）
  ruinColossus: {
    base: '30678f3b',
    rows: {
      4: '...ommmddmmddmmddmdmo...',
      16: 'omlmmomddmddmddmdommddo.',
    },
  },
  // 日輪の機神：胸の炉心と目が明滅する
  sunEngine: {
    base: '731fbd44',
    rows: {
      7: '...oMMMoomkwwkmooMMMo...',
      11: '.oMMMommommrrmmommoMMMo.',
      12: '.oMMMommomryyrmommoMMMo.',
      13: '..ooMoggommrrmmoggoMoo..',
    },
  },
  // 吸血鬼伯爵：マントの両端が下がる
  vampireCount: {
    base: '2ad4837a',
    rows: {
      5: '.......oowwwwwwoo.......',
      6: '.o....omowwkkwwomo....o.',
      7: 'omo...ommowwwwommo...omo',
      8: 'ommo..ommmMMMMmmmo..ommo',
      9: 'ommmoommmddwwddmmmoommmo',
      10: 'omMmmmmmmddwyddmmmmmmMmo',
      11: 'omMMmmmMmdddddmMmmMmMMmo',
      15: 'omMMMMMModdoddoMMMoMMMmo',
      16: 'omMMooMModdoddoMMo.MMMmo',
      17: 'omMo..oModdoddoMo..oMMmo',
      18: 'omo....ooddoddoo....omo.',
      19: '.o......oddoddo......o..',
    },
  },
  // 紅蓮竜：吐いている炎が小さくなる
  crimsonDragon: {
    base: 'ed42d6dc',
    rows: {
      10: '..rrrrrrrmmmmmmoomo.omo.',
      11: '.rrrrrrrommmmmmmoo...o..',
      12: '.rryyrrrommllmmmmo....o.',
      13: '.rrrrrrommllllmmmmo..omo',
      14: '..rrrr.ommllllmmmddoommo',
    },
  },
  // リヴァイアサン：足もとの波がきらめく
  leviathan: {
    base: '80c7d31f',
    rows: {
      14: '.ollo.omllllllmmdo..oo..',
      15: 'ollmmoomllllllmmdo.ollo.',
      16: 'olmmmmomllllllmmdoollmmo',
      17: 'ommwmmmwwmllllmmllmmmmmo',
      18: 'omwmmmmmmllllllmmmmwmdmo',
      19: 'ommmmwmmmmmmmmmmmmmmmdmo',
      20: 'ommmmmmmwwmmmmmwwmmmddmo',
    },
  },
  // 轟雷竜：雲から落ちる稲妻が黄色く光る
  thunderDragon: {
    base: '2376dc61',
    rows: {
      18: '...oyyo.ooyyoo.ooyyo....',
      19: '..oyyo..oyyo...oyyo.....',
      20: '...oyyo..oyyo...oyyo....',
      21: '....oyo...oyyo...oyo....',
    },
  },
  // 岩鱗の地竜王：背中の岩がきらめく
  elderEarthDragon: {
    base: 'bf19b930',
    rows: {
      3: '......o..oMMwMMooMMMo...',
      4: '.....oMooMMwMMMMMMwMMo..',
      5: '....oMMMMMwMMMMMMwMMMMo.',
      6: '...oMMwMMMMMMMDMMMMMDDo.',
      7: '..ooMwMMMMMDDMMMMMMMDDo.',
    },
  },
  // 暁の聖竜：翼を下ろす。背中の光輪が明るくなる
  dawnDragon: {
    base: '63c0a0d3',
    rows: {
      1: '.........owwoyyyyoo.....',
      2: '........owwoyyyyyyyo....',
      3: '...ooooowwoyyooooyyyo...',
      4: '.oommmmmmmmoo....oyyo...',
      5: 'ommmmmkwmmmmo.....oyyo..',
      6: 'omkmmmmmmmmmmo....oyyo..',
      7: 'omwmmwmmwmmmmo....oyyo..',
      8: '.ommmmmmmllmmmo...oyyo..',
      9: '..ooooooollmmmmo..oyyo..',
      10: '........oMllmmmyooyy....',
      11: '.oo.....oMyllmmmyyyyooo.',
      12: 'ollo.....oyyllmmmyyoollo',
      13: 'olllo...ooolllmmmmollllo',
      14: 'ollllooommmllllmmmlllllo',
      15: 'ollllllmmmmllllmmmlllllo',
      16: 'ollmlllmmmmllllmmmlllmlo',
      17: '.ollmlmmmmmmllmmmmmlmllo',
      18: '.ollllommmmmmmmmmmollllo',
      19: '..olllommmmmmmmmmmoollo.',
      20: '...ooommmommmmmmmmmmoo..',
    },
  },
  // 常闇の冥竜：額の目が光る。闇の水面がゆれる
  abyssDragon: {
    base: 'edcfbd2b',
    rows: {
      4: '.olloommmmmwywmmmmmoollo',
      5: '.olllmmmmmmmymmmmmmmlllo',
      20: 'odddddddmmmddmmmdddddddo',
    },
  },
}
